import * as Vitest from "vitest";

import * as VscodeUndoTracker from "../../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as Vscode from "../../vscode";
import * as TextDocumentSession from "../text_document_session";

Vitest.describe("undoing and redoing a change", () => {
    Vitest.it("takes the change back, and makes it again", () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const edited = new Vscode.EventEmitter<{
            undo(): void;
            redo(): void;
        }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        >(edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new TextDocumentSession.TextDiff("milk", "bread");
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        const undone = session.document.text;
        editsRecorded[0].redo();
        const redone = session.document.text;

        Vitest.expect([undone, redone]).toEqual(["milk", "bread"]);
    });

    Vitest.it("undo and redo register no new undo step", () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const edited = new Vscode.EventEmitter<{
            undo(): void;
            redo(): void;
        }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        >(edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new TextDocumentSession.TextDiff("milk", "bread");
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        editsRecorded[0].redo();

        Vitest.expect(editsRecorded).toHaveLength(1);
    });
});
