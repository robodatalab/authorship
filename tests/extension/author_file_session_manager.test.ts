import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../extension/vscode_runtime/author_file_session";
import * as AuthorFileSessionManager from "../../extension/vscode_runtime/author_file_session_manager";
import * as Vscode from "./vscode";

const STORY_FILE = "/stories/the_door.author";

const PANEL = {
    webview: {
        options: {},
        html: "",
        cspSource: "vscode-resource:",
        asWebviewUri: (uri: unknown) => uri,
        postMessage: () => Promise.resolve(true),
        onDidReceiveMessage: () => ({ dispose: () => undefined }),
    },
    onDidDispose: () => ({ dispose: () => undefined }),
    onDidChangeViewState: () => ({ dispose: () => undefined }),
};

Vitest.beforeEach(() => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("reverting a document", () => {
    Vitest.it("brings back the document as its file holds it", async () => {
        Vscode.files.clear();
        Vscode.files.set(
            STORY_FILE,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
                [],
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);
        session.modifyDocument(() => {
            const unsavedDocument = Storydoc.Document.deserialize(
                `<!-- cell: markdown id="c1" -->

She opened the door.
`,
            );
            return unsavedDocument;
        });

        await sessionManager.revertCustomDocument(session);
        const document = session.document;

        Vitest.expect(document.serialize()).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
    });
});

Vitest.describe("opening a document", () => {
    Vitest.it(
        "gives the session of the document it opens to every manager factory",
        async () => {
            Vscode.files.clear();
            Vscode.files.set(
                STORY_FILE,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            const sessionsGiven: AuthorFileSession.AuthorFileSession[] = [];
            class TestedManagerFactory
                implements AuthorFileSessionManager.ManagerFactory
            {
                buildManager(
                    session: AuthorFileSession.AuthorFileSession,
                ): void {
                    sessionsGiven.push(session);
                }
            }
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                    [new TestedManagerFactory(), new TestedManagerFactory()],
                );

            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file(STORY_FILE) as never,
                {} as never,
            );

            Vitest.expect(sessionsGiven).toEqual([session, session]);
        },
    );
});
