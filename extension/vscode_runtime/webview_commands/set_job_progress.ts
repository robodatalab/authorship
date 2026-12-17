import type * as AsyncJobProgressTracker from "../async_jobs/async_job_progress_tracker";
import * as CommandSerialization from "../command_serialization";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

@CommandSerialization.registerCommand
export class SetJobProgressWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(
        readonly jobId: string,
        readonly jobProgress: AsyncJobProgressTracker.JobProgress,
    ) {}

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
