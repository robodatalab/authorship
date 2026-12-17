// CHANGE 1: the place that manages highlights
import type * as vscode from "vscode";

import type * as AuthorFileSession from "../author_file_session";
import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import * as SetTextReferences from "../webview_commands/set_text_references";
import * as CommandSerialization from "../command_serialization";

export class HighlightManager implements AuthorFileSession.ContentManager {
    private readonly highlights = new Map<
        string,
        TextReferencesSynchronizer.TextReference[]
    >();

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}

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
        const message = CommandSerialization.serializeCommand(command);
        void this.panel.webview.postMessage(message);
    }
}
