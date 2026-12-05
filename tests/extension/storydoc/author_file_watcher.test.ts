import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileSessionManager from "../../../extension/vscode_runtime/author_file_session_manager";
import type * as Cell from "authordoc/storydoc/cell";
import * as Parser from "authordoc/storydoc/parser";
import * as Storydoc from "authordoc/storydoc";
import * as Vscode from "../vscode";

const DOCUMENT_PATH = "/stories/expat_pet.author";

interface OpenEditor {
    typeIntoTheCell(cellId: string, markdown: string): Promise<void>;
    theAuthorIsEditingTheCell(cellId: string | null): Promise<void>;
    save(): Promise<void>;
    theFileWasWrittenElsewhere(text: string): Promise<void>;
    theCellsOnThePage(): string[];
    documentsSentToThePage(): number;
}

async function openEditor(text: string): Promise<OpenEditor> {
    Vscode.files.clear();
    Vscode.files.set(DOCUMENT_PATH, text);
    Vscode.watchersOnTheFiles.length = 0;

    const provider = new AuthorFileSessionManager.AuthorFileSessionManager(
        { extensionUri: Vscode.Uri.file("/extension") } as never,
        Vscode.window.createOutputChannel("Authorship") as never,
    );
    const session = await provider.openCustomDocument(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        {} as never,
    );

    const documentsSentToThePage: string[][] = [];
    let cellsOnThePage: Cell.Cell[] = [];
    let receiveFromThePage: (message: unknown) => void = () => undefined;
    const panel = {
        webview: {
            options: {},
            html: "",
            cspSource: "vscode-resource:",
            asWebviewUri: (uri: unknown) => uri,
            postMessage: (message: {
                type: string;
                cells?: string[];
                cellsThePageTyped?: string[];
            }) => {
                if (message.type === "setAllCells" && message.cells) {
                    documentsSentToThePage.push(message.cells);
                    cellsOnThePage = message.cells.flatMap((written) => {
                        const documentWritten =
                            Storydoc.Document.deserialize(written);
                        return documentWritten.cells;
                    });
                } else if (
                    message.type === "updateCells" &&
                    message.cells &&
                    message.cellsThePageTyped
                ) {
                    const changed = [
                        ...message.cells,
                        ...message.cellsThePageTyped,
                    ];
                    documentsSentToThePage.push(changed);
                    const cellsChanged = changed.flatMap((written) => {
                        const documentWritten =
                            Storydoc.Document.deserialize(written);
                        return documentWritten.cells;
                    });
                    cellsOnThePage = cellsOnThePage.map(
                        (drawing) =>
                            cellsChanged.find(
                                (cell) => cell.uniqueId === drawing.uniqueId,
                            ) ?? drawing,
                    );
                }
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
    provider.resolveCustomEditor(session, panel as never);
    receiveFromThePage({ type: "ready" });
    await new Promise((settled) => setTimeout(settled, 0));

    return {
        typeIntoTheCell: async (cellId: string, markdown: string) => {
            receiveFromThePage({ type: "typed", cellId, markdown });
            await new Promise((settled) => setTimeout(settled, 0));
        },
        theAuthorIsEditingTheCell: async (cellId: string | null) => {
            receiveFromThePage({ type: "editing", cellId });
            await new Promise((settled) => setTimeout(settled, 0));
        },
        theFileWasWrittenElsewhere: async (text: string) => {
            Vscode.files.set(DOCUMENT_PATH, text);
            await Vscode.watchersOnTheFiles[0].theFileChanged();
            await new Promise((settled) => setTimeout(settled, 0));
        },
        theCellsOnThePage: () =>
            cellsOnThePage.map((cell) => {
                const cellAsWritten = cell.serialize();
                const cellText = Parser.deserializeSource(cellAsWritten);
                return cellText;
            }),
        save: () => provider.saveCustomDocument(session),
        documentsSentToThePage: () => documentsSentToThePage.length,
    };
}

const TWO_CELLS = [
    '<!-- cell: markdown id="one" -->',
    "",
    "The lantern",
    "",
    '<!-- cell: markdown id="two" -->',
    "",
    "The door",
    "",
].join("\n");

function theFileNowReads(one: string, two: string): string {
    return [
        '<!-- cell: markdown id="one" -->',
        "",
        one,
        "",
        '<!-- cell: markdown id="two" -->',
        "",
        two,
        "",
    ].join("\n");
}

let editor: OpenEditor;

Vitest.beforeEach(async () => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    editor = await openEditor(TWO_CELLS);
});

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("the watcher on the author file, when the editor saves it itself", () => {
    Vitest.it("says nothing to the page, the file holding what the document holds", async () => {
        await editor.typeIntoTheCell("one", "The lantern went out\n");
        await editor.save();
        const sentBeforeTheWatcherFired = editor.documentsSentToThePage();

        await Vscode.watchersOnTheFiles[0].theFileChanged();
        await new Promise((settled) => setTimeout(settled, 0));

        Vitest.expect(editor.documentsSentToThePage()).toBe(
            sentBeforeTheWatcherFired,
        );
    });
});

Vitest.describe("the watcher on the author file, when somebody else writes it", () => {
    Vitest.it("takes the whole file when no cell is being edited", async () => {
        await editor.theFileWasWrittenElsewhere(
            theFileNowReads("A lantern", "A door"),
        );

        Vitest.expect(editor.theCellsOnThePage()).toEqual(["A lantern", "A door"]);
    });

    Vitest.it("leaves the cell being edited as the author has it and takes the rest", async () => {
        await editor.theAuthorIsEditingTheCell("one");
        await editor.typeIntoTheCell("one", "The lantern went out");

        await editor.theFileWasWrittenElsewhere(
            theFileNowReads("A lantern", "A door"),
        );

        Vitest.expect(editor.theCellsOnThePage()).toEqual([
            "The lantern went out",
            "A door",
        ]);
    });

    Vitest.it("takes that cell too once the author has left it", async () => {
        await editor.theAuthorIsEditingTheCell("one");
        await editor.typeIntoTheCell("one", "The lantern went out");
        await editor.theAuthorIsEditingTheCell(null);

        await editor.theFileWasWrittenElsewhere(
            theFileNowReads("A lantern", "A door"),
        );

        Vitest.expect(editor.theCellsOnThePage()).toEqual(["A lantern", "A door"]);
    });
});
