import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";
import * as Diff from "authordoc/diff";

@CommandSerialization.registerCommand
export class UpdateCellsWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    private readonly diffText: string;

    constructor(diff: Diff.AuthorDocDiff) {
        this.diffText = diff.serialize();
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const diff = Diff.AuthorDocDiff.deserialize(this.diffText);
        const document = state.document.modifyDocument((story) => {
            const updatedStory = diff.apply(story);
            return updatedStory;
        });
        const newState = state.with({ document });
        return newState;
    }
}
