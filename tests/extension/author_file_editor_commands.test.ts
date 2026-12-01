import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileEditorProvider from "../../extension/vscode_runtime/author_file_editor_provider";
import type * as AuthorFileEditorSession from "../../extension/vscode_runtime/author_file_editor_session";
import * as Vscode from "./vscode";

const DOCUMENT_PATH = "/stories/expat_pet.author";

interface OpenEditor {
    session: AuthorFileEditorSession.AuthorFileEditorSession;
    save(): Promise<void>;
    theAuthorAsksFor(commandName: string): void;
    theAuthorTypes(markdown: string): void;
}

async function openEditor(text: string): Promise<OpenEditor> {
    Vscode.files.clear();
    Vscode.files.set(DOCUMENT_PATH, text);

    const provider = new AuthorFileEditorProvider.AuthorFileEditorProvider(
        { extensionUri: Vscode.Uri.file("/extension") } as never,
        Vscode.window.createOutputChannel("Authorship") as never,
    );
    const session = await provider.openCustomDocument(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        {} as never,
    );
    let receiveFromThePage: (message: unknown) => void = () => undefined;
    provider.resolveCustomEditor(session, {
        webview: {
            options: {},
            html: "",
            cspSource: "vscode-resource:",
            asWebviewUri: (uri: unknown) => uri,
            postMessage: () => Promise.resolve(true),
            onDidReceiveMessage: (listener: (message: unknown) => void) => {
                receiveFromThePage = listener;
                return { dispose: () => undefined };
            },
        },
        onDidDispose: () => ({ dispose: () => undefined }),
        onDidChangeViewState: () => ({ dispose: () => undefined }),
    } as never);

    return {
        session,
        save: () => provider.saveCustomDocument(session),
        theAuthorAsksFor: (commandName: string) =>
            receiveFromThePage({
                type: "invoke",
                commandName,
                commandArguments: {},
            }),
        theAuthorTypes: (markdown: string) =>
            receiveFromThePage({ type: "typed", cellId: "c1", markdown }),
    };
}

function theModelServerNeverAnswers(): void {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
}

let editor: OpenEditor;

Vitest.beforeEach(async () => {
    theModelServerNeverAnswers();
    editor = await openEditor(
        '<!-- cell: markdown id="c1" -->\n\nThe lantern\n',
    );
});

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("a command still waiting for the model server", () => {
    Vitest.it("leaves the author free to go on writing", async () => {
        editor.theAuthorAsksFor("checkProse");

        editor.theAuthorTypes("The lantern burned");

        await vi.waitFor(() =>
            Vitest.expect(editor.session.document.text).toContain(
                "The lantern burned",
            ),
        );
    });

    Vitest.it("leaves the author free to save", async () => {
        editor.theAuthorAsksFor("checkProse");
        editor.theAuthorTypes("The lantern burned");

        await editor.save();

        Vitest.expect(Vscode.files.get(DOCUMENT_PATH)).toContain(
            "The lantern burned",
        );
    });
});
