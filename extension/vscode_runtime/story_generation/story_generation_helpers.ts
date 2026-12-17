import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as Parser from "authordoc/storydoc/parser";
import type * as AuthorFileSession from "../author_file_session";
import type * as StoryGenerationWorkflow from "./story_generation_workflow";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";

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

export class CellRemovalCheck implements Diff.AuthorDocChangeVisitor<boolean> {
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

class ProposedCellIds implements Diff.AuthorDocChangeVisitor<string[]> {
    visitCellAdded(cellAdded: Diff.CellAdded): string[] {
        return [cellAdded.cell.uniqueId];
    }

    visitCellRemoved(_cellRemoved: Diff.CellRemoved): string[] {
        return [];
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): string[] {
        return [];
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): string[] {
        return [];
    }

    visitCellTextChanged(cellTextChanged: Diff.CellTextChanged): string[] {
        return [cellTextChanged.cellId];
    }
}

class DiffRewrittenAsSuggestion implements Diff.AuthorDocChangeVisitor<Diff.AuthorDocDiff> {
    constructor(private readonly documentToSuggestIn: Storydoc.Document) {}

    visitCellAdded(cellAdded: Diff.CellAdded): Diff.AuthorDocDiff {
        const addedCellText = cellAdded.cell.serialize();
        const addedSource = Parser.deserializeSource(addedCellText);
        const sourceRemoved = Diff.CellTextChanged.fromTexts(
            cellAdded.cell.uniqueId,
            addedSource,
            "",
        );
        const addedCellDocument = Storydoc.Document.fromCells([cellAdded.cell]);
        const emptyCellDocument = sourceRemoved.apply(addedCellDocument);
        const emptyCell = emptyCellDocument.cells[0];
        emptyCell.startSuggestion();
        const emptyCellAdded = new Diff.CellAdded(
            cellAdded.cellIndex,
            emptyCell,
        );
        const sourceWritten = sourceRemoved.invert();
        const suggestion = new Diff.AuthorDocDiff([
            emptyCellAdded,
            sourceWritten,
        ]);
        return suggestion;
    }

    visitCellRemoved(_cellRemoved: Diff.CellRemoved): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellTextChanged(
        cellTextChanged: Diff.CellTextChanged,
    ): Diff.AuthorDocDiff {
        const cellBefore = this.documentToSuggestIn.cellWithId(
            cellTextChanged.cellId,
        );
        if (cellBefore === undefined) {
            return new Diff.AuthorDocDiff([]);
        }
        const cellWithTheSuggestion = cellBefore.clone();
        cellWithTheSuggestion.startSuggestion();
        const suggestionStarted = new Diff.CellHeaderChanged(
            cellBefore,
            cellWithTheSuggestion,
        );
        const suggestion = new Diff.AuthorDocDiff([
            suggestionStarted,
            cellTextChanged,
        ]);
        return suggestion;
    }
}

export function diffAsSuggestion(
    diff: Diff.AuthorDocChange,
    documentToSuggestIn: Storydoc.Document,
): Diff.AuthorDocDiff {
    const diffRewrittenAsSuggestion = new DiffRewrittenAsSuggestion(
        documentToSuggestIn,
    );
    const suggestion = diff.accept(diffRewrittenAsSuggestion);
    return suggestion;
}

export function listProposedCellIds(
    proposedChanges: Diff.AuthorDocDiff,
): string[] {
    const proposedCellIds = new ProposedCellIds();
    const cellIdOfEveryChange = proposedChanges.changes.flatMap((change) => {
        const cellIdsOfTheChange = change.accept(proposedCellIds);
        return cellIdsOfTheChange;
    });
    const uniqueCellIds = new Set(cellIdOfEveryChange);
    return [...uniqueCellIds];
}

export class WorkflowCancellationListener
    implements AuthorFileSession.DiffListener
{
    constructor(
        private readonly workflow: StoryGenerationWorkflow.StoryGenerationWorkflow,
    ) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const progressCellRemovalCheck = new CellRemovalCheck(
            this.workflow.progressCellId,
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
