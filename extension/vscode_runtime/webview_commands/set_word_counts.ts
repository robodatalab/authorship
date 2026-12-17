import * as CommandSerialization from "../command_serialization";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

@CommandSerialization.registerCommand
export class SetWordCountsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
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
