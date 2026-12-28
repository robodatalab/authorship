import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("applying a diff", () => {
    Vitest.it(
        "changes the document and leaves the result as the diff gives it",
        () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            const diff = new TextDocumentSession.TextDiff("milk", "bread  ");

            session.applyDiffFromWebview(diff);

            Vitest.expect(session.document.text).toBe("bread  ");
        },
    );

    Vitest.it(
        "tells the diff listeners the document before and the same diff",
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
            const diff = new TextDocumentSession.TextDiff("milk", "bread");

            session.applyDiffFromWebview(diff);

            Vitest.expect(changesReceived).toEqual([
                [
                    new TextDocumentSession.TextDocument("milk"),
                    new TextDocumentSession.TextDiff("milk", "bread"),
                ],
            ]);
        },
    );

    Vitest.it("an empty diff tells the listeners nothing", () => {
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
        const emptyDiff = new TextDocumentSession.TextDiff("milk", "milk");

        session.applyDiffFromWebview(emptyDiff);

        Vitest.expect(changesReceived).toEqual([]);
    });
});
