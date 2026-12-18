import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../author_file_session";
import * as AuthorFileSessionManager from "../../author_file_session_manager";
import type * as VscodeCommandExecutor from "../../vscode_command_executor";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StateStageDone from "./state_stage_done";
import * as WorkflowState from "./workflow_state";

@WorkflowState.register(
    StoryGenerationProgressCell.StoryGenerationStageState.AwaitingReview,
)
export class StateMonitorJobResultsReview
    implements WorkflowState.WorkflowState, AuthorFileSession.DiffListener
{
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.AwaitingReview;
    private stateController: WorkflowState.WorkflowStateController | null =
        null;
    private subscription: vscode.Disposable | null = null;

    constructor(readonly stageId: string) {}

    start(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.stateController = controller;
        this.subscription = session.subscribeToDiffs(this);
        const progressCell = controller.getProgressCell(session.document);
        const isNothingToReview =
            progressCell.addedCells.length === 0 &&
            progressCell.changedCells.length === 0;
        if (isNothingToReview) {
            const stageDone = new StateStageDone.StateStageDone(this.stageId);
            controller.setState(stageDone, session);
        }
    }

    stop(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.subscription?.dispose();
        this.subscription = null;
    }

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const controller = this.stateController;
        if (controller === null) {
            return;
        }
        const updatedDocument = baselineDiff.apply(baseline);
        const progressCell = controller.getProgressCell(updatedDocument);
        // The session runs this listener and WorkflowCancellationListener in
        // no guaranteed order, so the progress cell may already be deleted.
        if (progressCell === undefined) {
            return;
        }
        const pendingAddedCells = progressCell.addedCells.filter((cellId) =>
            hasSuggestion(updatedDocument, cellId),
        );
        const pendingChangedCells = progressCell.changedCells.filter((cellId) =>
            hasSuggestion(updatedDocument, cellId),
        );
        const isAnyCellReviewed =
            pendingAddedCells.length < progressCell.addedCells.length ||
            pendingChangedCells.length < progressCell.changedCells.length;
        if (!isAnyCellReviewed) {
            return;
        }
        const rejectedAddedCells = progressCell.addedCells.filter((cellId) =>
            isSuggestionRejected(baseline, updatedDocument, cellId),
        );

        const stageCellsUpdate: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const keptCells = document.cells.filter(
                        (cell) => !rejectedAddedCells.includes(cell.uniqueId),
                    );
                    document.setCells(keptCells);
                    const progressCellToUpdate =
                        controller.getProgressCell(document);
                    progressCellToUpdate.addedCells = pendingAddedCells;
                    progressCellToUpdate.changedCells = pendingChangedCells;
                    return document;
                });
                const isEveryCellReviewed =
                    pendingAddedCells.length === 0 &&
                    pendingChangedCells.length === 0;
                if (isEveryCellReviewed) {
                    const stageDone = new StateStageDone.StateStageDone(
                        this.stageId,
                    );
                    controller.setState(stageDone, sessionToUpdate);
                }
            },
        };
        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        void commandQueue?.send(stageCellsUpdate);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}

function hasSuggestion(document: Storydoc.Document, cellId: string): boolean {
    const cell = document.cellWithId(cellId);
    const isSuggested = cell?.hasSuggestion() === true;
    return isSuggested;
}

function isSuggestionRejected(
    documentBefore: Storydoc.Document,
    documentAfter: Storydoc.Document,
    cellId: string,
): boolean {
    const cellBefore = documentBefore.cellWithId(cellId);
    const cellAfter = documentAfter.cellWithId(cellId);
    if (cellBefore === undefined || cellAfter === undefined) {
        return false;
    }
    const acceptedCell = cellBefore.clone();
    acceptedCell.acceptSuggestion();
    const rejectedCell = cellBefore.clone();
    rejectedCell.rejectSuggestion();
    const cellAfterText = cellAfter.serialize();
    const acceptedCellText = acceptedCell.serialize();
    const rejectedCellText = rejectedCell.serialize();
    const isRejected =
        cellAfterText === rejectedCellText &&
        cellAfterText !== acceptedCellText;
    return isRejected;
}
