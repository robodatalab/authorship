import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

export const DELETE_JOB_PROGRESS = "deleteJobProgress";

export class DeleteJobProgressWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(readonly jobId: string) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): DeleteJobProgressWebviewCommand {
        const jobId = serialized.jobId as string;
        const command = new DeleteJobProgressWebviewCommand(jobId);
        return command;
    }

    serialize(): Record<string, unknown> {
        return {
            type: DELETE_JOB_PROGRESS,
            jobId: this.jobId,
        };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const jobProgress = { ...state.jobProgress };
        delete jobProgress[this.jobId];
        const newState = state.with({ jobProgress });
        return newState;
    }
}
