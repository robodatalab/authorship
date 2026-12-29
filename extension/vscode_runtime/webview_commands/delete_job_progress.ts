import * as CommandSerialization from "../../messaging/command_serialization";
import type * as WebviewCommand from "../../messaging/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";

@CommandSerialization.registerCommand
export class DeleteJobProgressWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    constructor(readonly jobId: string) {}

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const jobProgress = { ...state.jobProgress };
        delete jobProgress[this.jobId];
        const newState = state.with({ jobProgress });
        return newState;
    }
}
