import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as AuthorFileSessionManager from "../author_file_session_manager";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as StoryGenerationHelpers from "./story_generation_helpers";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";
import "./state_machine/state_run_job";
import * as WorkflowState from "./state_machine/workflow_state";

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
            new StoryGenerationHelpers.WorkflowCancellationListener(this);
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
        const currentStageId = progressCell.activeStageId(WorkflowState.STAGES);
        if (currentStageId === null) {
            this.stop(session);
            return;
        }
        const stageState = progressCell.getStageState(currentStageId);
        const recordedState = WorkflowState.createWorkflowState(
            stageState,
            currentStageId,
        );
        this.setState(recordedState, session);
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
                const isStillCurrent = this.currentState === state;
                if (!isStillCurrent) {
                    return;
                }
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
