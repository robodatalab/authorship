import type * as vscode from "vscode";

import { AuthorDocDiff } from "authordoc/diff";
import { Document } from "authordoc/storydoc";
import { WordCounter } from "authordoc/synchronizers/word_counter";
import type { DocumentListener } from "../author_file_editor_session";
import { SetWordCountsWebviewCommand } from "../webview_commands/set_word_counts";

export class WordCounts implements DocumentListener {
    private readonly wordCounter = new WordCounter();
    private document = new Document("");

    constructor(private readonly panel: vscode.WebviewPanel) {}

    documentChanged(document: Document): void {
        const previousDocument = this.document;
        const diff = AuthorDocDiff.diff(previousDocument, document);
        this.document = document;
        this.wordCounter.synchronize(previousDocument, diff);
        this.send();
    }

    send(): void {
        const command = new SetWordCountsWebviewCommand(
            this.wordCounter.wordsInEverySection,
            this.wordCounter.wordsInTheDocument,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
