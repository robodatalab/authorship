import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../author_file_session";
import * as AuthorFileSessionManager from "../../author_file_session_manager";
import type * as VscodeCommandExecutor from "../../vscode_command_executor";
import * as StoryGenerationHelpers from "../story_generation_helpers";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StateStageDone from "./state_stage_done";
import type * as WorkflowState from "./workflow_state";

export class StateMonitorJobResultsReview
    implements WorkflowState.WorkflowState, AuthorFileSession.DiffListener
{
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.AwaitingReview;
    private stateController: WorkflowState.WorkflowStateController | null =
        null;
    private subscription: vscode.Disposable | null = null;
    private addedCellIds: string[] = [];

    constructor(
        readonly stageId: string,
        private readonly jobResults: Diff.AuthorDocDiff,
    ) {}

    start(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.stateController = controller;
        this.subscription = session.subscribeToDiffs(this);
        const jobResults = this.jobResults;
        const suggestedCellIds =
            StoryGenerationHelpers.listProposedCellIds(jobResults);
        this.addedCellIds = suggestedCellIds.filter(
            (cellId) => session.document.cellWithId(cellId) === undefined,
        );
        session.modifyDocument((document) => {
            let documentWithSuggestions = document.clone();
            for (const diff of jobResults.changes) {
                const suggestion = StoryGenerationHelpers.diffAsSuggestion(
                    diff,
                    documentWithSuggestions,
                );
                documentWithSuggestions = suggestion.apply(
                    documentWithSuggestions,
                );
            }
            const progressCell = controller.getProgressCell(
                documentWithSuggestions,
            );
            progressCell.managedCells = suggestedCellIds;
            return documentWithSuggestions;
        });
        if (suggestedCellIds.length === 0) {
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
        const managedCells = progressCell.managedCells;
        const reviewedCellIds = managedCells.filter(
            (cellId) =>
                updatedDocument.cellWithId(cellId)?.hasSuggestion() !== true,
        );
        if (reviewedCellIds.length === 0) {
            return;
        }
        const remainingManagedCells = managedCells.filter(
            (cellId) => !reviewedCellIds.includes(cellId),
        );
        const revertedCellIds = reviewedCellIds.filter(
            (cellId) =>
                this.addedCellIds.includes(cellId) &&
                isSuggestionRejected(baseline, updatedDocument, cellId),
        );

        const managedCellsUpdate: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const keptCells = document.cells.filter(
                        (cell) => !revertedCellIds.includes(cell.uniqueId),
                    );
                    document.setCells(keptCells);
                    const progressCellToUpdate =
                        controller.getProgressCell(document);
                    progressCellToUpdate.managedCells = remainingManagedCells;
                    return document;
                });
                if (remainingManagedCells.length === 0) {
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
        void commandQueue?.send(managedCellsUpdate);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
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
