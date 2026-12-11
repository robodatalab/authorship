// CHANGE 1: the place that manages highlights
import type * as vscode from "vscode";

import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import * as SetTextReferences from "../webview_commands/set_text_references";

export class HighlightManager {
    private readonly highlights = new Map<
        string,
        TextReferencesSynchronizer.TextReference[]
    >();

    constructor(private readonly panel: vscode.WebviewPanel) {}

    setHighlights(
        commandType: string,
        highlights: TextReferencesSynchronizer.TextReference[],
    ): void {
        this.highlights.set(commandType, [...highlights]);
        this.send();
    }

    updateHighlights(
        update: (
            highlights: TextReferencesSynchronizer.TextReference[],
        ) => void,
    ): void {
        const allHighlights = [...this.highlights.values()].flat();
        update(allHighlights);
        this.send();
    }

    private send(): void {
        const highlights = Object.fromEntries(this.highlights);
        const command = new SetTextReferences.SetTextReferencesWebviewCommand(
            highlights,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
