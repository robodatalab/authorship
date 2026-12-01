import * as Vitest from "vitest";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import type * as AuthorFileEditorCommandCards from "../../../../extension/webview/author_editor/author_file_editor_command_cards";
import type * as Cell from "authordoc/cells/cell";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("two commands drawn as one button", () => {
    const FOLD_COMMANDS: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[] =
        [
            {
                commandName: "foldCell",
                buttonGroup: "cell",
                iconClassName: "codicon codicon-fold-up",
                tooltip: "Fold this section away",
                drawnWhenTheCellIsFolded: false,
            },
            {
                commandName: "unfoldCell",
                buttonGroup: "cell",
                iconClassName: "codicon codicon-fold-down",
                tooltip: "Unfold this section",
                drawnWhenTheCellIsFolded: true,
            },
        ];

    async function buttonsBeside(cell: Cell.Cell): Promise<string[]> {
        await CanvasTestHarness.mountCanvas({
            cells: [cell],
            cellDrawings: {
                markdown: () => <AuthorFileEditorCell.AuthorFileEditorCell />,
            },
            commands: FOLD_COMMANDS,
        });
        return [
            ...document.querySelectorAll(
                "button.author-file-editor-cell-actions-button",
            ),
        ].map((button) => button.getAttribute("title") ?? "");
    }

    Vitest.it("draws the one for the state the cell is in", async () => {
        Vitest.expect(
            await buttonsBeside(CanvasTestHarness.markdownCell("one")),
        ).toEqual(["Fold this section away"]);
    });

    Vitest.it("draws the other one once the cell says otherwise", async () => {
        Vitest.expect(
            await buttonsBeside(
                new MarkdownCell.MarkdownCell("one", true, null, "one"),
            ),
        ).toEqual(["Unfold this section"]);
    });

    Vitest.it(
        "asks for the command that was drawn, not the one that was not",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new MarkdownCell.MarkdownCell("one", true, null, "one"),
                ],
                cellDrawings: {
                    markdown: () => (
                        <AuthorFileEditorCell.AuthorFileEditorCell />
                    ),
                },
                commands: FOLD_COMMANDS,
            });

            await CanvasTestHarness.click(
                document.querySelector(
                    "button.author-file-editor-cell-actions-button",
                )!,
            );

            Vitest.expect(CanvasTestHarness.posted).toEqual([
                {
                    type: "invoke",
                    commandName: "unfoldCell",
                    commandArguments: { cellId: "one" },
                },
            ]);
        },
    );
});
