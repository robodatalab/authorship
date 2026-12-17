import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileSessionManager from "../../extension/vscode_runtime/author_file_session_manager";
import type * as AuthorFileSession from "../../extension/vscode_runtime/author_file_session";
import * as CommandSerialization from "../../extension/vscode_runtime/command_serialization";
import * as CheckProse from "../../extension/vscode_runtime/runtime_commands/check_prose";
import type * as VscodeCommandExecutor from "../../extension/vscode_runtime/vscode_command_executor";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Vscode from "./vscode";

const DOCUMENT_PATH = "/stories/expat_pet.author";

interface OpenEditor {
    session: AuthorFileSession.AuthorFileSession;
    save(): Promise<void>;
    theAuthorAsksFor(command: VscodeCommandExecutor.RuntimeCommand): void;
}

async function openEditor(text: string): Promise<OpenEditor> {
    Vscode.files.clear();
    Vscode.files.set(DOCUMENT_PATH, text);

    const provider = new AuthorFileSessionManager.AuthorFileSessionManager(
        { extensionUri: Vscode.Uri.file("/extension") } as never,
        Vscode.window.createOutputChannel("Authorship") as never,
    );
    const session = await provider.openCustomDocument(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        {} as never,
    );
    let receiveFromThePage: (message: string) => void = () => undefined;
    provider.resolveCustomEditor(session, {
        webview: {
            options: {},
            html: "",
            cspSource: "vscode-resource:",
            asWebviewUri: (uri: unknown) => uri,
            postMessage: () => Promise.resolve(true),
            onDidReceiveMessage: (listener: (message: string) => void) => {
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
        theAuthorAsksFor: (command: VscodeCommandExecutor.RuntimeCommand) => {
            const message = CommandSerialization.serializeCommand(command);
            receiveFromThePage(message);
        },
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
    Vitest.it("leaves the author free to save", async () => {
        const checkProse = new CheckProse.CheckProseCommand();
        editor.theAuthorAsksFor(checkProse);
        const textTyped = CellTextChanged.CellTextChanged.fromTexts(
            "c1",
            "The lantern",
            "The lantern burned",
        );
        const diff = new Diff.AuthorDocDiff([textTyped]);
        editor.session.applyDiffFromWebview(diff);

        await editor.save();

        Vitest.expect(Vscode.files.get(DOCUMENT_PATH)).toContain(
            "The lantern burned",
        );
    });
});
