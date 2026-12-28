import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("modifying the document", () => {
    Vitest.it(
        "replaces the document with the modified one, made consistent",
        () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );

            session.modifyDocument(
                () => new TextDocumentSession.TextDocument("  bread  "),
            );

            Vitest.expect(session.document.text).toBe("bread");
        },
    );

    Vitest.it("tells the document listeners the consistent document", () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const textsReceived: string[] = [];
        session.subscribeToDocument({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDocument: (_session, document) => {
                textsReceived.push(document.text);
            },
        });

        session.modifyDocument(
            () => new TextDocumentSession.TextDocument("  bread  "),
        );

        Vitest.expect(textsReceived).toEqual(["milk", "bread"]);
    });

    Vitest.it(
        "tells the diff listeners the document before and the change",
        () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            const changesReceived: unknown[] = [];
            session.subscribeToDiffs({
                onAttached: () => undefined,
                onDetached: () => undefined,
                onDiff: (_session, baseline, baselineDiff) => {
                    changesReceived.push([baseline, baselineDiff]);
                },
            });

            session.modifyDocument(
                () => new TextDocumentSession.TextDocument("  bread  "),
            );

            Vitest.expect(changesReceived).toEqual([
                [
                    new TextDocumentSession.TextDocument("milk"),
                    new TextDocumentSession.TextDiff("milk", "bread"),
                ],
            ]);
        },
    );

    Vitest.it(
        "a modification that throws leaves the document as it was",
        () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );

            const modifying = () =>
                session.modifyDocument((document) => {
                    document.text = "bread";
                    throw new Error("The modification failed.");
                });

            Vitest.expect(modifying).toThrow("The modification failed.");
            Vitest.expect(session.document.text).toBe("milk");
        },
    );
});

Vitest.describe("modifying the document asynchronously", () => {
    Vitest.it(
        "replaces the document once the modification is done",
        async () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );

            await session.modifyDocumentAsync(async () => {
                await Promise.resolve();
                return new TextDocumentSession.TextDocument("bread");
            });

            Vitest.expect(session.document.text).toBe("bread");
        },
    );
});
