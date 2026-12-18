import * as Vitest from "vitest";

import * as StateMonitorJobResultsReview from "../../../../extension/vscode_runtime/story_generation/state_machine/state_monitor_job_results_review";
import * as StateRunJob from "../../../../extension/vscode_runtime/story_generation/state_machine/state_run_job";
import * as StateStageDone from "../../../../extension/vscode_runtime/story_generation/state_machine/state_stage_done";
import * as WorkflowState from "../../../../extension/vscode_runtime/story_generation/state_machine/workflow_state";
import * as StoryGenerationProgressCell from "../../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";

Vitest.describe("createWorkflowState", () => {
    Vitest.it("runs the job of a stage that is not done", () => {
        const state = WorkflowState.createWorkflowState(
            StoryGenerationProgressCell.StoryGenerationStageState.NotDone,
            "concepts",
        );

        Vitest.expect(state).toStrictEqual(
            new StateRunJob.StateRunJob("concepts"),
        );
    });

    Vitest.it("reviews the results of a stage awaiting review", () => {
        const state = WorkflowState.createWorkflowState(
            StoryGenerationProgressCell.StoryGenerationStageState
                .AwaitingReview,
            "concepts",
        );

        Vitest.expect(state).toStrictEqual(
            new StateMonitorJobResultsReview.StateMonitorJobResultsReview(
                "concepts",
            ),
        );
    });

    Vitest.it("moves on from a stage that is done", () => {
        const state = WorkflowState.createWorkflowState(
            StoryGenerationProgressCell.StoryGenerationStageState.Done,
            "concepts",
        );

        Vitest.expect(state).toStrictEqual(
            new StateStageDone.StateStageDone("concepts"),
        );
    });

    Vitest.it(
        "refuses a stage state no workflow state is registered for",
        () => {
            Vitest.expect(() =>
                WorkflowState.createWorkflowState(
                    "Paused" as never,
                    "concepts",
                ),
            ).toThrow('No workflow state is registered for "Paused"');
        },
    );
});
