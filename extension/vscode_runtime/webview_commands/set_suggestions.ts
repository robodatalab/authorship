import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "./webview_render_state";
import * as Parser from "authordoc/parser";
import type * as Suggestion from "authordoc/suggestion";

export const SET_SUGGESTIONS = "setSuggestions";

export class SetSuggestionsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(readonly suggestions: readonly Suggestion.Suggestion[]) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): SetSuggestionsWebviewCommand {
        const written = serialized.suggestions as string;
        const suggestions = Parser.parseSuggestions(written);
        const command = new SetSuggestionsWebviewCommand(suggestions);
        return command;
    }

    serialize(): Record<string, unknown> {
        const suggestions = Parser.serialize([], this.suggestions);
        return { type: SET_SUGGESTIONS, suggestions };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({ suggestions: [...this.suggestions] });
        return newState;
    }
}
