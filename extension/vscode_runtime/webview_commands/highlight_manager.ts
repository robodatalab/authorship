import type * as vscode from "vscode";

import * as HighlightsLibrary from "../../highlights/highlight_manager";
import * as CommandSerialization from "../../messaging/command_serialization";
import * as SetTextReferences from "./set_text_references";

export class HighlightManager extends HighlightsLibrary.HighlightManager {
    constructor(panel: vscode.WebviewPanel) {
        super((highlights) => {
            const command =
                new SetTextReferences.SetTextReferencesWebviewCommand(
                    highlights,
                );
            const message = CommandSerialization.serializeCommand(command);
            void panel.webview.postMessage(message);
        });
    }
}
