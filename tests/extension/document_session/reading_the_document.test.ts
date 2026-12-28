import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("reading the document", () => {
    Vitest.it("gives the document as it stands", () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );

        const document = session.document;

        Vitest.expect(document.text).toBe("milk");
    });

    Vitest.it(
        "changing the document it gives leaves the session's document as it was",
        () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );

            const document = session.document;
            document.text = "bread";

            Vitest.expect(session.document.text).toBe("milk");
        },
    );
});
