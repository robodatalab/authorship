import type * as AuthorFileSession from "../../author_file_session";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StateRunJob from "./state_run_job";
import * as WorkflowState from "./workflow_state";

@WorkflowState.register(
    StoryGenerationProgressCell.StoryGenerationStageState.Done,
)
export class StateStageDone implements WorkflowState.WorkflowState {
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.Done;

    constructor(readonly stageId: string) {}

    start(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        const progressCell = controller.getProgressCell(session.document);
        const nextStageId = progressCell.activeStageId(WorkflowState.STAGES);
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
