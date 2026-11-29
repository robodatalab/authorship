import type * as vscode from "vscode";

import type { AuthorDocDiff } from "authordoc/diff";
import type { Document } from "authordoc/storydoc";
import { CharacterRangeSynchronizer } from "authordoc/synchronizers/character_range_synchronizer";
import {
    applyEverySuggestion,
    type DiffListener,
} from "../author_file_editor_session";
import type { AuthorFileEditorFindMatch } from "../runtime_commands/find_in_the_document";
import { SetFindMatchesWebviewCommand } from "../webview_commands/set_find_matches";

export class FindMatches implements DiffListener {
    private readonly findMatches: AuthorFileEditorFindMatch[] = [];
    private readonly rangeSynchronizer = new CharacterRangeSynchronizer(
        this.findMatches,
    );

    constructor(private readonly panel: vscode.WebviewPanel) {}

    set(findMatches: AuthorFileEditorFindMatch[]): void {
        this.findMatches.splice(0, this.findMatches.length, ...findMatches);
        this.send();
    }

    diffApplied(documentBefore: Document, diff: AuthorDocDiff): void {
        const suggestedDocumentBefore = applyEverySuggestion(documentBefore);
        this.rangeSynchronizer.synchronize(suggestedDocumentBefore, diff);
        this.send();
    }

    send(): void {
        const command = new SetFindMatchesWebviewCommand([...this.findMatches]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
