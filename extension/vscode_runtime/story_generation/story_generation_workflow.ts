import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as AuthorFileSessionManager from "../author_file_session_manager";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as StoryGenerationDiffHelpers from "./story_generation_diff_helpers";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";
import * as StateRunJob from "./state_machine/state_run_job";
import type * as WorkflowState from "./state_machine/workflow_state";

export const STAGES = [
    "concepts",
    "plots",
    "mesh",
    "scenes",
    "choices",
    "validity",
];

export class StoryGenerationWorkflow
    implements
        AuthorFileSession.ContentManager,
        WorkflowState.WorkflowStateController
{
    private workflowManager: vscode.Disposable | null = null;
    private cancellationListener: vscode.Disposable | null = null;

    private currentState: WorkflowState.WorkflowState | null = null;

    constructor(readonly progressCellId: string) {}

    getProgressCell(
        document: Storydoc.Document,
    ): StoryGenerationProgressCell.StoryGenerationProgressCell {
        return document.cellWithId(
            this.progressCellId,
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
    }

    onAttached(session: AuthorFileSession.AuthorFileSession): void {
        const cancellationListener =
            new StoryGenerationDiffHelpers.WorkflowCancellationListener(this);
        this.cancellationListener =
            session.subscribeToDiffs(cancellationListener);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {
        this.cancellationListener?.dispose();
        this.cancellationListener = null;
    }

    start(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager = session.registerManager(this);

        const progressCell = this.getProgressCell(session.document);
        const currentStageId = progressCell.activeStageId(STAGES);
        if (currentStageId === null) {
            this.stop(session);
            return;
        }
        const runJob = new StateRunJob.StateRunJob(currentStageId);
        this.setState(runJob, session);
    }

    stop(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager?.dispose();
        this.workflowManager = null;
        this.setState(null, session);
        const progressCell = this.getProgressCell(session.document);
        if (progressCell === undefined) {
            return;
        }
        session.modifyDocument((document) => {
            const progressCell = this.getProgressCell(document);
            progressCell.isFinished = true;
            return document;
        });
    }

    setState(
        state: WorkflowState.WorkflowState | null,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.currentState?.stop(this, session);
        this.currentState = state;
        if (state === null) {
            return;
        }
        const stateStart: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const progressCell = this.getProgressCell(document);
                    progressCell.setStageState(state.stageId, state.stageState);
                    return document;
                });
                state.start(this, sessionToUpdate);
            },
        };
        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        void commandQueue?.send(stateStart);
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
