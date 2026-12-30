import type * as JobProgressTracker from "../../async_jobs/job_progress_tracker";
import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";

@CommandSerialization.registerCommand
export class SetJobProgressWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    constructor(
        readonly jobId: string,
        readonly jobProgress: JobProgressTracker.JobProgress,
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
