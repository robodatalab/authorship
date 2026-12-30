import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";

@CommandSerialization.registerCommand
export class SetWordCountsWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    constructor(
        readonly wordsInEverySection: Record<string, number>,
        readonly wordsInTheDocument: number,
    ) {}

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({
            wordsInEverySection: this.wordsInEverySection,
            wordsInTheDocument: this.wordsInTheDocument,
        });
        return newState;
    }
}
