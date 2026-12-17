import * as CommandSerialization from "../command_serialization";
import type * as WebviewRenderState from "../webview_render_state";
import "./delete_job_progress";
import "./set_all_cells";
import "./set_job_progress";
import "./set_text_references";
import "./set_word_counts";
import "./update_cells";

export interface WebviewCommand {
    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState;
}

export function deserializeWebviewCommand(text: string): WebviewCommand {
    const command =
        CommandSerialization.deserializeCommand<WebviewCommand>(text);
    return command;
}
