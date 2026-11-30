import { describe, expect, it } from "vitest";
import { AuthorFileEditorCell } from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import type { WebviewAuthorDocumentCommandCard } from "../../../../extension/webview/author_editor/author_file_editor_command_cards";
import type { Cell } from "authordoc/cells/cell";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import {
    markdownCell,
    mountCanvas,
    click,
    posted,
} from "./canvas_test_harness";

describe("two commands drawn as one button", () => {
    const FOLD_COMMANDS: WebviewAuthorDocumentCommandCard[] = [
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

    async function buttonsBeside(cell: Cell): Promise<string[]> {
        await mountCanvas({
            cells: [cell],
            cellDrawings: { markdown: () => <AuthorFileEditorCell /> },
            commands: FOLD_COMMANDS,
        });
        return [
            ...document.querySelectorAll(
                "button.author-file-editor-cell-actions-button",
            ),
        ].map((button) => button.getAttribute("title") ?? "");
    }

    it("draws the one for the state the cell is in", async () => {
        expect(await buttonsBeside(markdownCell("one"))).toEqual([
            "Fold this section away",
        ]);
    });

    it("draws the other one once the cell says otherwise", async () => {
        expect(
            await buttonsBeside(new MarkdownCell("one", true, null, "one")),
        ).toEqual(["Unfold this section"]);
    });

    it("asks for the command that was drawn, not the one that was not", async () => {
        await mountCanvas({
            cells: [new MarkdownCell("one", true, null, "one")],
            cellDrawings: { markdown: () => <AuthorFileEditorCell /> },
            commands: FOLD_COMMANDS,
        });

        await click(
            document.querySelector(
                "button.author-file-editor-cell-actions-button",
            )!,
        );

        expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "unfoldCell",
                commandArguments: { cellId: "one" },
            },
        ]);
    });
});
