import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("changing the document in response to a change", () => {
    Vitest.it("refuses the second change and keeps the first", () => {
        const file = Vscode.Uri.file("/notes/list.txt");
        const session = new TextDocumentSession.TextDocumentSession(
            file as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDiff: () => {
                session.modifyDocument(
                    () => new TextDocumentSession.TextDocument("bread"),
                );
            },
            onDetached: () => undefined,
        });

        Vitest.expect(() =>
            session.modifyDocument(
                () => new TextDocumentSession.TextDocument("eggs"),
            ),
        ).toThrow("A document change cannot start another one.");
        Vitest.expect(session.document.text).toBe("eggs");
    });

    Vitest.it("accepts the next change after refusing one", () => {
        const file = Vscode.Uri.file("/notes/list.txt");
        const session = new TextDocumentSession.TextDocumentSession(
            file as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const subscription = session.subscribeToDiffs({
            onAttached: () => undefined,
            onDiff: () => {
                session.applyDiffFromWebview(
                    new TextDocumentSession.TextDiff("eggs", "bread"),
                );
            },
            onDetached: () => undefined,
        });
        Vitest.expect(() =>
            session.modifyDocument(
                () => new TextDocumentSession.TextDocument("eggs"),
            ),
        ).toThrow("A document change cannot start another one.");
        subscription.dispose();

        session.modifyDocument(
            () => new TextDocumentSession.TextDocument("butter"),
        );

        Vitest.expect(session.document.text).toBe("butter");
    });
});
