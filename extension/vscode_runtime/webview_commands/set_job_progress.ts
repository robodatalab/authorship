import type * as AsyncJobProgressTracker from "../async_jobs/async_job_progress_tracker";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

export const SET_JOB_PROGRESS = "setJobProgress";

export class SetJobProgressWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(
        readonly jobId: string,
        readonly jobProgress: AsyncJobProgressTracker.JobProgress,
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): SetJobProgressWebviewCommand {
        const jobId = serialized.jobId as string;
        const jobProgress =
            serialized.jobProgress as AsyncJobProgressTracker.JobProgress;
        const command = new SetJobProgressWebviewCommand(jobId, jobProgress);
        return command;
    }

    serialize(): Record<string, unknown> {
        return {
            type: SET_JOB_PROGRESS,
            jobId: this.jobId,
            jobProgress: this.jobProgress,
        };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const jobProgress = {
            ...state.jobProgress,
            [this.jobId]: this.jobProgress,
        };
        const newState = state.with({ jobProgress });
        return newState;
    }
}
