import type * as vscode from "vscode";

import type * as DocumentSession from "../document_session";

export class VsCodeUndoTracker<
    Document extends DocumentSession.SerializableDocument<Document>,
    Diff extends DocumentSession.ReversibleDiff<Document>,
> implements DocumentSession.DiffListener<Document, Diff> {
    private isReplayingUndoStep = false;

    constructor(
        private readonly edited: vscode.EventEmitter<
            vscode.CustomDocumentEditEvent<
                DocumentSession.DocumentSession<Document, Diff>
            >
        >,
    ) {}

    onAttached(): void {}

    onDetached(): void {}

    onDiff(
        session: DocumentSession.DocumentSession<Document, Diff>,
        _documentBaseline: Document,
        diff: Diff,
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
        session: DocumentSession.DocumentSession<Document, Diff>,
        diff: DocumentSession.ReversibleDiff<Document>,
    ): void {
        this.isReplayingUndoStep = true;
        try {
            session.modifyDocument((document: Document) => {
                const replayedDocument = diff.apply(document);
                return replayedDocument;
            });
        } finally {
            this.isReplayingUndoStep = false;
        }
    }
}
