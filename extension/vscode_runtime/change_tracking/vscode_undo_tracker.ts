import type * as vscode from "vscode";

import type { AuthorDocDiff } from "authordoc/diff";
import type { Document } from "authordoc/storydoc";
import type {
    AuthorFileEditorSession,
    DiffListener,
} from "../author_file_editor_session";

export class VsCodeUndoTracker implements DiffListener {
    constructor(
        private readonly session: AuthorFileEditorSession,
        private readonly edited: vscode.EventEmitter<
            vscode.CustomDocumentEditEvent<AuthorFileEditorSession>
        >,
    ) {}

    onDiff(_documentBaseline: Document, diff: AuthorDocDiff): void {
        this.edited.fire({
            document: this.session,
            label: "Edit",
            undo: () => {
                this.session.modifyDocument((document: Document) => {
                    const inverseDiff = diff.invert();
                    const undoneDocument = inverseDiff.applyTheDiff(document);
                    return undoneDocument;
                });
            },
            redo: () => {
                this.session.modifyDocument((document: Document) => {
                    const redoneDocument = diff.applyTheDiff(document);
                    return redoneDocument;
                });
            },
        });
    }
}
