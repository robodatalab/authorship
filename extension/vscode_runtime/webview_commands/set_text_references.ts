import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import * as CommandSerialization from "../command_serialization";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

@CommandSerialization.registerCommand
export class SetTextReferencesWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(
        readonly textReferences: Record<
            string,
            TextReferencesSynchronizer.TextReference[]
        >,
    ) {}

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({ textReferences: this.textReferences });
        return newState;
    }
}
