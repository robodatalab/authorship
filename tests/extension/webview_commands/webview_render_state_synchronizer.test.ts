import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";
import * as SetAllCells from "../../../extension/vscode_runtime/webview_commands/set_all_cells";
import * as UpdateCells from "../../../extension/vscode_runtime/webview_commands/update_cells";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";

Vitest.describe("DocumentRenderStateInitializer", () => {
    Vitest.it("sends the webview every cell of the document", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
        );
        const postMessage = vi.fn();
        const panel = { webview: { postMessage } };

        session.subscribeToDocument(
            new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                panel as never,
            ),
        );

        const setAllCells = new SetAllCells.SetAllCellsWebviewCommand([
            new MarkdownCell.MarkdownCell("1 2 3 4 5", false, "c1"),
        ]);
        Vitest.expect(postMessage).toHaveBeenCalledWith(
            CommandSerialization.serializeCommand(setAllCells),
        );
    });
});

Vitest.describe("DocumentRenderStateSynchronizer", () => {
    Vitest.it(
        "sends the webview the change to a document without suggestions",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            const postMessage = vi.fn();
            const panel = { webview: { postMessage } };
            session.subscribeToDiffs(
                new WebviewRenderStateSynchronizer.DocumentRenderStateSynchronizer(
                    panel as never,
                ),
            );
            const textChanged = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "1 2 3 4 5",
                    "6 7 8 9 10",
                ),
            ]);

            session.applyDiffFromWebview(textChanged);

            const updateCells = new UpdateCells.UpdateCellsWebviewCommand(
                textChanged,
            );
            Vitest.expect(postMessage).toHaveBeenCalledWith(
                CommandSerialization.serializeCommand(updateCells),
            );
        },
    );

    Vitest.it(
        "sends the webview the change to a document with suggestions",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\n1 2 3 4 5" -->

6 7 8 9 10
`,
            );
            const postMessage = vi.fn();
            const panel = { webview: { postMessage } };
            session.subscribeToDiffs(
                new WebviewRenderStateSynchronizer.DocumentRenderStateSynchronizer(
                    panel as never,
                ),
            );
            const suggestionChanged = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "6 7 8 9 10",
                    "11 12 13 14 15",
                ),
            ]);

            session.applyDiffFromWebview(suggestionChanged);

            const updateCells = new UpdateCells.UpdateCellsWebviewCommand(
                suggestionChanged,
            );
            Vitest.expect(postMessage).toHaveBeenCalledWith(
                CommandSerialization.serializeCommand(updateCells),
            );
        },
    );
});
