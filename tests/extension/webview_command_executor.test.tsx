import * as Vitest from "vitest";
import * as monaco from "monaco-editor/editor/editor.api";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Diff from "authordoc/diff";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../../extension/messaging/old_mechanism/command_serialization";
import * as SetAllCells from "../../extension/vscode_runtime/webview_commands/set_all_cells";
import * as UpdateCells from "../../extension/vscode_runtime/webview_commands/update_cells";
import * as WebviewCommandExecutor from "../../extension/webview/webview_command_executor";

Vitest.describe("WebviewCommandExecutor", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it("shows every cell of the document it receives", async () => {
        const setAllCells = new SetAllCells.SetAllCellsWebviewCommand([
            new MarkdownCell.MarkdownCell("1 2 3 4 5", false, "c1"),
            new MarkdownCell.MarkdownCell("6 7 8 9 10", false, "c2"),
        ]);
        const serializedSetAllCells =
            CommandSerialization.serializeCommand(setAllCells);
        const documentMessage = new MessageEvent("message", {
            data: serializedSetAllCells,
        });

        const executor = await React.act(async () => {
            const newExecutor =
                new WebviewCommandExecutor.WebviewCommandExecutor(
                    root,
                    () => undefined,
                );
            return newExecutor;
        });
        await React.act(async () => {
            executor.executeMessageReceivedFromVscodeRuntime(documentMessage);
        });

        const openEditors = monaco.editor.getEditors();
        const textsShown = openEditors.map((editor) => editor.getValue());
        Vitest.expect(textsShown).toEqual(["1 2 3 4 5", "6 7 8 9 10"]);
    });

    Vitest.it(
        "shows the properties suggested for a cell, and not the suggestion itself",
        async () => {
            const plotCell = new PlotCell.PlotCell(
                "One",
                [],
                [],
                "",
                false,
                "p1",
            );
            plotCell.startSuggestion();
            plotCell.setTitle("Two");
            const setAllCells = new SetAllCells.SetAllCellsWebviewCommand([
                plotCell,
            ]);
            const serializedSetAllCells =
                CommandSerialization.serializeCommand(setAllCells);
            const documentMessage = new MessageEvent("message", {
                data: serializedSetAllCells,
            });

            const executor = await React.act(async () => {
                const newExecutor =
                    new WebviewCommandExecutor.WebviewCommandExecutor(
                        root,
                        () => undefined,
                    );
                return newExecutor;
            });
            await React.act(async () => {
                executor.executeMessageReceivedFromVscodeRuntime(
                    documentMessage,
                );
            });

            const propertyInputs = document.querySelectorAll<HTMLInputElement>(
                '[data-owner="cellid-p1"] [data-owner^="property-"]',
            );
            const propertiesShown = Array.from(propertyInputs, (input) => [
                input.dataset.owner,
                input.value,
            ]);
            Vitest.expect(propertiesShown).toEqual([["property-title", "Two"]]);
        },
    );

    Vitest.it(
        "shows the change it receives to a document without suggestions",
        async () => {
            const setAllCells = new SetAllCells.SetAllCellsWebviewCommand([
                new MarkdownCell.MarkdownCell("1 2 3 4 5", false, "c1"),
            ]);
            const serializedSetAllCells =
                CommandSerialization.serializeCommand(setAllCells);
            const documentMessage = new MessageEvent("message", {
                data: serializedSetAllCells,
            });
            const textChanged = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "1 2 3 4 5",
                    "6 7 8 9 10",
                ),
            ]);
            const updateCells = new UpdateCells.UpdateCellsWebviewCommand(
                textChanged,
            );
            const serializedUpdateCells =
                CommandSerialization.serializeCommand(updateCells);
            const changeMessage = new MessageEvent("message", {
                data: serializedUpdateCells,
            });

            const executor = await React.act(async () => {
                const newExecutor =
                    new WebviewCommandExecutor.WebviewCommandExecutor(
                        root,
                        () => undefined,
                    );
                return newExecutor;
            });
            await React.act(async () => {
                executor.executeMessageReceivedFromVscodeRuntime(
                    documentMessage,
                );
            });
            await React.act(async () => {
                executor.executeMessageReceivedFromVscodeRuntime(changeMessage);
            });

            const openEditors = monaco.editor.getEditors();
            const textsShown = openEditors.map((editor) => editor.getValue());
            Vitest.expect(textsShown).toEqual(["6 7 8 9 10"]);
        },
    );

    Vitest.it(
        "shows the change it receives to a document with suggestions",
        async () => {
            const suggestedCell = new MarkdownCell.MarkdownCell(
                "1 2 3 4 5",
                false,
                "c1",
            );
            suggestedCell.startSuggestion();
            suggestedCell.setMarkdownText("6 7 8 9 10");
            const setAllCells = new SetAllCells.SetAllCellsWebviewCommand([
                suggestedCell,
            ]);
            const serializedSetAllCells =
                CommandSerialization.serializeCommand(setAllCells);
            const documentMessage = new MessageEvent("message", {
                data: serializedSetAllCells,
            });
            const suggestionChanged = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "6 7 8 9 10",
                    "11 12 13 14 15",
                ),
            ]);
            const updateCells = new UpdateCells.UpdateCellsWebviewCommand(
                suggestionChanged,
            );
            const serializedUpdateCells =
                CommandSerialization.serializeCommand(updateCells);
            const changeMessage = new MessageEvent("message", {
                data: serializedUpdateCells,
            });

            const executor = await React.act(async () => {
                const newExecutor =
                    new WebviewCommandExecutor.WebviewCommandExecutor(
                        root,
                        () => undefined,
                    );
                return newExecutor;
            });
            await React.act(async () => {
                executor.executeMessageReceivedFromVscodeRuntime(
                    documentMessage,
                );
            });
            await React.act(async () => {
                executor.executeMessageReceivedFromVscodeRuntime(changeMessage);
            });

            const openEditors = monaco.editor.getEditors();
            const textsShown = openEditors.map((editor) => editor.getValue());
            Vitest.expect(textsShown).toEqual(["11 12 13 14 15"]);
        },
    );
});
