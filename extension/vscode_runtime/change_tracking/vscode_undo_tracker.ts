import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";

export class VsCodeUndoTracker implements AuthorFileSession.DiffListener {
    private isReplayingUndoStep = false;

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
        if (this.isReplayingUndoStep) {
            return;
        }
        this.edited.fire({
            document: this.session,
            label: "Edit",
            undo: () => {
                const inverseDiff = diff.invert();
                this.replay(inverseDiff);
            },
            redo: () => {
                this.replay(diff);
            },
        });
    }

    private replay(diff: Diff.AuthorDocDiff): void {
        this.isReplayingUndoStep = true;
        try {
            this.session.modifyDocument((document: Storydoc.Document) => {
                const replayedDocument = diff.apply(document);
                return replayedDocument;
            });
        } finally {
            this.isReplayingUndoStep = false;
        }
    }
}
