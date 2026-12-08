import type * as CheckProse from "../runtime_commands/check_prose";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";

export const SET_PROSE_ERRORS = "setProseErrors";

export class SetProseErrorsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(readonly proseErrors: CheckProse.ProseCheckError[]) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): SetProseErrorsWebviewCommand {
        const proseErrors =
            serialized.proseErrors as CheckProse.ProseCheckError[];
        const command = new SetProseErrorsWebviewCommand(proseErrors);
        return command;
    }

    serialize(): Record<string, unknown> {
        return { type: SET_PROSE_ERRORS, proseErrors: this.proseErrors };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const newState = state.with({ proseErrors: this.proseErrors });
        return newState;
    }
}
