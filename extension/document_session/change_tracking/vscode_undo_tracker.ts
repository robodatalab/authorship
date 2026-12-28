import type * as vscode from "vscode";

import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";

export class VsCodeUndoTracker implements AuthorFileSession.DiffListener {
    private isReplayingUndoStep = false;

    constructor(
        private readonly edited: vscode.EventEmitter<
            vscode.CustomDocumentEditEvent<AuthorFileSession.AuthorFileSession>
        >,
    ) {}

    onAttached(): void {}

    onDetached(): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        _documentBaseline: Storydoc.Document,
        diff: Diff.AuthorDocDiff,
    ): void {
        if (this.isReplayingUndoStep) {
            return;
        }
        this.edited.fire({
            document: session,
            label: "Edit",
            undo: () => {
                const inverseDiff = diff.invert();
                this.replay(session, inverseDiff);
            },
            redo: () => {
                this.replay(session, diff);
            },
        });
    }

    // CHANGE 8: the undo tracker replays undo steps on the session it listens to
    private replay(
        session: AuthorFileSession.AuthorFileSession,
        diff: Diff.AuthorDocDiff,
    ): void {
        this.isReplayingUndoStep = true;
        try {
            session.modifyDocument((document: Storydoc.Document) => {
                const replayedDocument = diff.apply(document);
                return replayedDocument;
            });
        } finally {
            this.isReplayingUndoStep = false;
        }
    }
}
