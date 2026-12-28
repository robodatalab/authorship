// CHANGE 1: the place that manages highlights
import type * as vscode from "vscode";

import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CommandSerialization from "../../messaging/command_serialization";
import * as SetTextReferences from "./set_text_references";
import type * as TextReference from "./text_reference";

export class TextReferencesManager implements AuthorFileSession.ContentManager {
    private readonly textReferences = new Map<
        string,
        TextReference.TextReference[]
    >();

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}

    setTextReferences(
        commandType: string,
        textReferences: TextReference.TextReference[],
    ): void {
        this.textReferences.set(commandType, [...textReferences]);
        this.send();
    }

    updateTextReferences(
        update: (textReferences: TextReference.TextReference[]) => void,
    ): void {
        const allTextReferences = [...this.textReferences.values()].flat();
        update(allTextReferences);
        this.send();
    }

    private send(): void {
        const textReferences = Object.fromEntries(this.textReferences);
        const command = new SetTextReferences.SetTextReferencesWebviewCommand(
            textReferences,
        );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel.webview.postMessage(message);
    }
}
