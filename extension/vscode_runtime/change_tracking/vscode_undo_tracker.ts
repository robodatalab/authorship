import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileEditorSession from "../author_file_editor_session";

export class VsCodeUndoTracker implements AuthorFileEditorSession.DiffListener {
    constructor(
        private readonly session: AuthorFileEditorSession.AuthorFileEditorSession,
        private readonly edited: vscode.EventEmitter<
            vscode.CustomDocumentEditEvent<AuthorFileEditorSession.AuthorFileEditorSession>
        >,
    ) {}

    onDiff(
        _documentBaseline: Storydoc.Document,
        diff: Diff.AuthorDocDiff,
    ): void {
        this.edited.fire({
            document: this.session,
            label: "Edit",
            undo: () => {
                this.session.modifyDocument((document: Storydoc.Document) => {
                    const inverseDiff = diff.invert();
                    const undoneDocument = inverseDiff.applyTheDiff(document);
                    return undoneDocument;
                });
            },
            redo: () => {
                this.session.modifyDocument((document: Storydoc.Document) => {
                    const redoneDocument = diff.applyTheDiff(document);
                    return redoneDocument;
                });
            },
        });
    }
}
