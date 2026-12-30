import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";
import "./delete_job_progress";
import "./set_all_cells";
import "./set_job_progress";
import "./set_text_references";
import "./set_word_counts";
import "./update_cells";

export function deserializeWebviewCommand(
    text: string,
): WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    const command =
        CommandSerialization.deserializeCommand<
            WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState>
        >(text);
    return command;
}
