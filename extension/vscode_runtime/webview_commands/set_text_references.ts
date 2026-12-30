import type * as TextReference from "./text_reference";
import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";

@CommandSerialization.registerCommand
export class SetTextReferencesWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    constructor(
        readonly textReferences: Record<string, TextReference.TextReference[]>,
    ) {}

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({ textReferences: this.textReferences });
        return newState;
    }
}
