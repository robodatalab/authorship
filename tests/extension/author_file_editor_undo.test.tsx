import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";

import * as AuthorFileSessionManager from "../../extension/vscode_runtime/author_file_session_manager";
import * as Vscode from "./vscode";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const DOCUMENT_PATH = "/stories/expat_pet.author";

const listeningForThePage: [string, EventListenerOrEventListenerObject][] = [];

interface OpenEditor {
    fileDocument: { document: { text: string } };
    edits: { undo(): void; redo(): void }[];
}

async function openEditor(text: string): Promise<OpenEditor> {
    Vscode.files.clear();
    Vscode.files.set(DOCUMENT_PATH, text);

    const provider = new AuthorFileSessionManager.AuthorFileSessionManager(
        { extensionUri: Vscode.Uri.file("/extension") } as never,
        Vscode.window.createOutputChannel("Authorship") as never,
    );
    const edits: { undo(): void; redo(): void }[] = [];
    provider.onDidChangeCustomDocument((edit) =>
        edits.push(edit as unknown as { undo(): void; redo(): void }),
    );

    const fileDocument = await provider.openCustomDocument(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        {} as never,
    );

    let receiveFromThePage: (message: unknown) => void = () => undefined;
    const panel = {
        webview: {
            options: {},
            html: "",
            cspSource: "vscode-resource:",
            asWebviewUri: (uri: unknown) => uri,
            postMessage: (message: unknown) => {
                window.dispatchEvent(
                    new MessageEvent("message", { data: message }),
                );
                return Promise.resolve(true);
            },
            onDidReceiveMessage: (listener: (message: unknown) => void) => {
                receiveFromThePage = listener;
                return { dispose: () => undefined };
            },
        },
        onDidDispose: () => ({ dispose: () => undefined }),
        onDidChangeViewState: () => ({ dispose: () => undefined }),
    };
    provider.resolveCustomEditor(fileDocument, panel as never);

    document.body.innerHTML = '<div id="author-file-editor-root"></div>';
    (globalThis as Record<string, unknown>).acquireVsCodeApi = () => ({
        postMessage: (message: unknown) => receiveFromThePage(message),
    });
    vi.resetModules();
    for (const [type, listener] of listeningForThePage) {
        window.removeEventListener(type, listener);
    }
    listeningForThePage.length = 0;
    const addEventListenerItself = window.addEventListener.bind(window);
    window.addEventListener = ((
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions,
    ) => {
        listeningForThePage.push([type, listener]);
        addEventListenerItself(type, listener, options);
    }) as typeof window.addEventListener;
    await React.act(async () => {
        await import("../../extension/webview/cell_types/AuthorFileEditorMarkdownCell");
        await import("../../extension/webview/webview_command_executor");
    });
    window.addEventListener = addEventListenerItself;

    return {
        fileDocument: fileDocument as unknown as { document: { text: string } },
        edits,
    };
}

async function addMarkdownCellAtTheTop(): Promise<void> {
    const menu = document.querySelector(
        ".author-file-editor-insert-cell-menu",
    )!;
    await React.act(async () => {
        menu.querySelector("button")!.dispatchEvent(
            new MouseEvent("click", { bubbles: true }),
        );
    });
}

async function pressCtrlZ(): Promise<void> {
    await React.act(async () => {
        window.dispatchEvent(
            new KeyboardEvent("keydown", {
                key: "z",
                ctrlKey: true,
                bubbles: true,
            }),
        );
    });
}

async function undo(editor: OpenEditor): Promise<void> {
    await React.act(async () => {
        editor.edits[editor.edits.length - 1].undo();
    });
}

function cellsInTheFile(editor: OpenEditor): number {
    return editor.fileDocument.document.text.split("<!-- cell:").length - 1;
}

function cellsOnThePage(): number {
    return document.querySelectorAll(".author-file-editor-cell").length;
}

let editor: OpenEditor;

Vitest.beforeEach(async () => {
    Vscode.executedCommands.length = 0;
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    editor = await openEditor("<!-- cell: markdown -->\n\none\n");
});

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("undoing after two cells were added", () => {
    Vitest.it("takes one of the two out of the file", async () => {
        await addMarkdownCellAtTheTop();
        await addMarkdownCellAtTheTop();
        Vitest.expect(cellsInTheFile(editor)).toBe(3);

        await undo(editor);

        Vitest.expect(cellsInTheFile(editor)).toBe(2);
    });

    Vitest.it("takes one of the two off the page", async () => {
        await addMarkdownCellAtTheTop();
        await addMarkdownCellAtTheTop();
        Vitest.expect(cellsOnThePage()).toBe(3);

        await undo(editor);

        Vitest.expect(cellsOnThePage()).toBe(2);
    });
});

Vitest.describe("what one Ctrl+Z asks the host for", () => {
    Vitest.it(
        "asks for nothing, since VS Code runs undo from the keystroke itself",
        async () => {
            await addMarkdownCellAtTheTop();
            await addMarkdownCellAtTheTop();

            await pressCtrlZ();

            Vitest.expect(Vscode.executedCommands).toEqual([]);
        },
    );
});
