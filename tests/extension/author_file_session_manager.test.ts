import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as AuthorFileSessionManager from "../../extension/vscode_runtime/author_file_session_manager";
import type * as VscodeCommandExecutor from "../../extension/vscode_runtime/vscode_command_executor";
import * as Vscode from "./vscode";

Vitest.describe("reverting a document", () => {
    Vitest.beforeEach(() => {
        vi.stubGlobal("fetch", () => new Promise(() => undefined));
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("brings back the document as its file holds it", async () => {
        Vscode.files.clear();
        Vscode.files.set(
            "/stories/the_door.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/the_door.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);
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

        Vitest.expect(document.cells).toEqual([
            new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
        ]);
    });
});

Vitest.describe("the command queue of a session", () => {
    Vitest.beforeEach(() => {
        vi.stubGlobal("fetch", () => new Promise(() => undefined));
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("runs the commands sent to it on the session", async () => {
        Vscode.files.clear();
        Vscode.files.set(
            "/stories/the_door.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/the_door.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);
        const openTheDoor: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToChange) => {
                sessionToChange.modifyDocument(() => {
                    const changedDocument = Storydoc.Document.deserialize(
                        `<!-- cell: markdown id="c1" -->

She opened the door.
`,
                    );
                    return changedDocument;
                });
            },
        };

        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        await commandQueue?.send(openTheDoor);
        const document = session.document;

        Vitest.expect(document.cells).toEqual([
            new MarkdownCell.MarkdownCell("She opened the door.", false, "c1"),
        ]);
    });
});
