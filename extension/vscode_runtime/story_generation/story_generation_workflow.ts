import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";

const STAGES = ["concepts", "plots", "mesh", "scenes", "choices", "validity"];

export class StoryGenerationWorkflow
    implements AuthorFileSession.ContentManager
{
    private workflowManager: vscode.Disposable | null = null;
    private cancellationListener: vscode.Disposable | null = null;

    constructor(
        private readonly _progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    ) {}

    get progressCell(): StoryGenerationProgressCell.StoryGenerationProgressCell {
        return this._progressCell;
    }

    onAttached(session: AuthorFileSession.AuthorFileSession): void {
        const cancellationListener = new WorkflowCancellationListener(this);
        this.cancellationListener =
            session.subscribeToDiffs(cancellationListener);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {
        this.cancellationListener?.dispose();
        this.cancellationListener = null;
    }

    start(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager = session.registerManager(this);
    }

    stop(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager?.dispose();
        this.workflowManager = null;
        const progressCell = session.document.cellWithId(
            this.progressCell.uniqueId,
        );
        if (progressCell === undefined) {
            return;
        }
        session.modifyDocument((document) => {
            const progressCell = document.cellWithId(
                this.progressCell.uniqueId,
            ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
            progressCell.isFinished = true;
            return document;
        });
    }

    private step(session: AuthorFileSession.AuthorFileSession): void {
        // TODO:to be implemented
    }
}

class WorkflowCancellationListener implements AuthorFileSession.DiffListener {
    constructor(private readonly workflow: StoryGenerationWorkflow) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const progressCellRemovalCheck = new CellRemovalCheck(
            this.workflow.progressCell.uniqueId,
        );
        const isProgressCellRemoved = baselineDiff.changes.some((change) =>
            change.accept(progressCellRemovalCheck),
        );
        if (isProgressCellRemoved) {
            this.workflow.stop(session);
        }
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}

class CellRemovalCheck implements Diff.AuthorDocChangeVisitor<boolean> {
    constructor(private readonly cellId: string) {}

    visitCellAdded(_cellAdded: Diff.CellAdded): boolean {
        return false;
    }

    visitCellRemoved(cellRemoved: Diff.CellRemoved): boolean {
        const isTheCell = cellRemoved.cell.uniqueId === this.cellId;
        return isTheCell;
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): boolean {
        return false;
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): boolean {
        return false;
    }

    visitCellTextChanged(_cellTextChanged: Diff.CellTextChanged): boolean {
        return false;
    }
}

export function getActiveProgressCell(
    document: Storydoc.Document,
): StoryGenerationProgressCell.StoryGenerationProgressCell | null {
    const progressCells = document.cells.filter(
        (
            cell,
        ): cell is StoryGenerationProgressCell.StoryGenerationProgressCell =>
            cell instanceof
            StoryGenerationProgressCell.StoryGenerationProgressCell,
    );
    const progressCell = progressCells.find((cell) => !cell.isFinished) ?? null;
    return progressCell;
}
