import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as SetAllCells from "./set_all_cells";
import * as UpdateCells from "./update_cells";
import * as CommandSerialization from "../../messaging/command_serialization";

/**
 * We treat the render representation of the edited document as an
 * externally synchronized representation and use the document listener
 * to update it.
 */
export class DocumentRenderStateInitializer
    implements AuthorFileSession.DocumentListener
{
    private isFirstDocumentSent = false;

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        if (this.isFirstDocumentSent) {
            return;
        }
        this.isFirstDocumentSent = true;
        const command = new SetAllCells.SetAllCellsWebviewCommand(
            document.cells,
        );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel.webview.postMessage(message);
    }
}

export class DocumentRenderStateSynchronizer
    implements AuthorFileSession.DiffListener
{
    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    // CHANGE 6: listeners get the session they listen to
    onDiff(
        _session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        if (baselineDiff.isEmpty()) {
            return;
        }
        const command = new UpdateCells.UpdateCellsWebviewCommand(baselineDiff);
        const message = CommandSerialization.serializeCommand(command);
        void this.panel.webview.postMessage(message);
    }
}
