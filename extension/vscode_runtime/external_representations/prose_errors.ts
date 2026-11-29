import type * as vscode from "vscode";

import type { AuthorDocDiff } from "authordoc/diff";
import type { Document } from "authordoc/storydoc";
import { CharacterRangeSynchronizer } from "authordoc/synchronizers/character_range_synchronizer";
import {
    applyEverySuggestion,
    type DiffListener,
} from "../author_file_editor_session";
import type { ProseCheckError } from "../runtime_commands/check_prose";
import { SetProseErrorsWebviewCommand } from "../webview_commands/set_prose_errors";

export class ProseErrors implements DiffListener {
    private readonly proseErrors: ProseCheckError[] = [];
    private readonly rangeSynchronizer = new CharacterRangeSynchronizer(
        this.proseErrors,
    );

    constructor(private readonly panel: vscode.WebviewPanel) {}

    set(proseErrors: ProseCheckError[]): void {
        this.proseErrors.splice(0, this.proseErrors.length, ...proseErrors);
        this.send();
    }

    diffApplied(documentBefore: Document, diff: AuthorDocDiff): void {
        const suggestedDocumentBefore = applyEverySuggestion(documentBefore);
        this.rangeSynchronizer.synchronize(suggestedDocumentBefore, diff);
        this.send();
    }

    send(): void {
        const command = new SetProseErrorsWebviewCommand([...this.proseErrors]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
