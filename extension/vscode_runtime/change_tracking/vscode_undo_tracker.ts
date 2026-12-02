import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";

export class VsCodeUndoTracker implements AuthorFileSession.DiffListener {
    constructor(
        private readonly session: AuthorFileSession.AuthorFileSession,
        private readonly edited: vscode.EventEmitter<
            vscode.CustomDocumentEditEvent<AuthorFileSession.AuthorFileSession>
        >,
    ) {}

    onAttached(): void {}

    onDetached(): void {}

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
