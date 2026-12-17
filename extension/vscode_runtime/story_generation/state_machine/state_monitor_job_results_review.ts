import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../author_file_session";
import * as AuthorFileSessionManager from "../../author_file_session_manager";
import type * as VscodeCommandExecutor from "../../vscode_command_executor";
import * as StoryGenerationDiffHelpers from "../story_generation_diff_helpers";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../story_generation_workflow";
import * as StateRunJob from "./state_run_job";
import type * as WorkflowState from "./workflow_state";

export class StateMonitorJobResultsReview
    implements WorkflowState.WorkflowState, AuthorFileSession.DiffListener
{
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.AwaitingReview;
    private stateController: WorkflowState.WorkflowStateController | null =
        null;
    private subscription: vscode.Disposable | null = null;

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
            StoryGenerationDiffHelpers.listProposedCellIds(jobResults);
        session.modifyDocument((document) => {
            let documentWithSuggestions = document.clone();
            for (const diff of jobResults.changes) {
                const suggestion = StoryGenerationDiffHelpers.diffAsSuggestion(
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
        const remainingManagedCells = progressCell.managedCells.filter(
            (cellId) =>
                updatedDocument.cellWithId(cellId)?.hasSuggestion() === true,
        );

        const managedCellsUpdate: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const progressCellToUpdate =
                        controller.getProgressCell(document);
                    progressCellToUpdate.managedCells = remainingManagedCells;
                    return document;
                });
            },
        };
        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        void commandQueue?.send(managedCellsUpdate);

        const reviewedProgressCell = controller.getProgressCell(
            session.document,
        );
        const nextStageId = reviewedProgressCell.activeStageId(
            StoryGenerationWorkflow.STAGES,
        );
        if (nextStageId === null) {
            controller.stop(session);
            return;
        }
        const runJob = new StateRunJob.StateRunJob(nextStageId);
        controller.setState(runJob, session);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}
