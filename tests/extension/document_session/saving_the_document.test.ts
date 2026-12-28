import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("saving the document", () => {
    Vitest.beforeEach(() => Vscode.files.clear());

    Vitest.it("writes the document to the file it is given", async () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );

        await session.save(Vscode.Uri.file("/notes/copy.txt") as never);

        Vitest.expect(Vscode.files.get("/notes/copy.txt")).toBe("milk");
    });
});
