import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

export const SET_TEXT_REFERENCES = "setTextReferences";

export class SetTextReferencesWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(
        readonly textReferences: Record<
            string,
            TextReferencesSynchronizer.TextReference[]
        >,
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): SetTextReferencesWebviewCommand {
        const textReferences = serialized.textReferences as Record<
            string,
            TextReferencesSynchronizer.TextReference[]
        >;
        const command = new SetTextReferencesWebviewCommand(textReferences);
        return command;
    }

    serialize(): Record<string, unknown> {
        return {
            type: SET_TEXT_REFERENCES,
            textReferences: this.textReferences,
        };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({ textReferences: this.textReferences });
        return newState;
    }
}
