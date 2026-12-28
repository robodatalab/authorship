import * as Vitest from "vitest";

import * as FileWatcher from "../../../../extension/document_session/change_tracking/file_watcher";
import * as Vscode from "../../vscode";
import * as TextDocumentSession from "../text_document_session";

Vitest.describe("watchTheFileForChanges", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
        Vscode.watchersOnTheFiles.length = 0;
    });

    Vitest.it(
        "reloads the document when something else writes its file",
        async () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            FileWatcher.watchTheFileForChanges(
                session,
                (text) => new TextDocumentSession.TextDocument(text),
            );
            Vscode.files.set("/notes/list.txt", "bread");

            await Vscode.watchersOnTheFiles[0].theFileChanged();

            Vitest.expect(session.document.text).toBe("bread");
        },
    );

    Vitest.it(
        "changes nothing when the session itself saves the document",
        async () => {
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            FileWatcher.watchTheFileForChanges(
                session,
                (text) => new TextDocumentSession.TextDocument(text),
            );
            const changesReceived: unknown[] = [];
            session.subscribeToDiffs({
                onAttached: () => undefined,
                onDetached: () => undefined,
                onDiff: (_session, baseline, baselineDiff) => {
                    changesReceived.push([baseline, baselineDiff]);
                },
            });
            await session.save(Vscode.Uri.file("/notes/list.txt") as never);

            await Vscode.watchersOnTheFiles[0].theFileChanged();

            Vitest.expect(changesReceived).toEqual([]);
        },
    );

    Vitest.it("stops reloading once it is disposed", async () => {
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const watchingTheFile = FileWatcher.watchTheFileForChanges(
            session,
            (text) => new TextDocumentSession.TextDocument(text),
        );
        watchingTheFile.dispose();
        Vscode.files.set("/notes/list.txt", "bread");

        await Vscode.watchersOnTheFiles[0].theFileChanged();

        Vitest.expect(session.document.text).toBe("milk");
    });
});
