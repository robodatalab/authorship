import type * as AuthorFileSession from "../../author_file_session";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../story_generation_workflow";
import * as StateRunJob from "./state_run_job";
import type * as WorkflowState from "./workflow_state";

export class StateStageDone implements WorkflowState.WorkflowState {
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.Done;

    constructor(readonly stageId: string) {}

    start(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        const progressCell = controller.getProgressCell(session.document);
        const nextStageId = progressCell.activeStageId(
            StoryGenerationWorkflow.STAGES,
        );
        if (nextStageId === null) {
            controller.stop(session);
            return;
        }
        const runJob = new StateRunJob.StateRunJob(nextStageId);
        controller.setState(runJob, session);
    }

    stop(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {}
}
