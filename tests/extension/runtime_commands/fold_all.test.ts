import * as Vitest from "vitest";

import * as FoldAll from "../../../extension/vscode_runtime/runtime_commands/fold_all";
import * as AuthorFileEditorCommandCards from "../../../extension/webview/author_editor_old/author_file_editor_command_cards";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as OpenStory from "./open_story";

const FOLD_ALL = new FoldAll.FoldAllCommand(true);
const UNFOLD_ALL = new FoldAll.FoldAllCommand(false);

Vitest.describe("FoldAllCommand — folds and unfolds the whole document", () => {
    Vitest.it("folds every cell away", () => {
        const session = OpenStory.storyOfThreeCells();

        FOLD_ALL.invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.getFolded()),
        ).toEqual([true, true, true]);
    });

    Vitest.it("unfolds every cell, the prose included", () => {
        const session = OpenStory.openStory(
            '<!-- cell: chapter title="One" id="c1" folded="true" -->\n\n<!-- cell: markdown id="c2" folded="true" -->\n\nShe saw the door.\n',
        );

        UNFOLD_ALL.invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.getFolded()),
        ).toEqual([false, false]);
    });

    Vitest.it("leaves the prose alone", () => {
        const session = OpenStory.storyOfThreeCells();

        FOLD_ALL.invoke(session);

        const cell = session.document.cellWithId(
            "c2",
        ) as MarkdownCell.MarkdownCell;
        Vitest.expect(cell.markdownText).toBe("She saw the door.");
    });

    Vitest.it("does nothing to a document with no cells at all", () => {
        const session = OpenStory.openStory("");

        FOLD_ALL.invoke(session);

        Vitest.expect(session.document.cells).toEqual([]);
    });
});

Vitest.describe("FoldAllCommand — which of the two is drawn", () => {
    Vitest.it("offers to fold a cell that is not folded", () => {
        Vitest.expect(
            AuthorFileEditorCommandCards.AUTHOR_FILE_EDITOR_COMMAND_CARDS.find(
                (card) => card.commandName === "foldAll",
            )?.drawnWhenTheCellIsFolded,
        ).toBe(false);
    });

    Vitest.it("offers to unfold a cell that is folded", () => {
        Vitest.expect(
            AuthorFileEditorCommandCards.AUTHOR_FILE_EDITOR_COMMAND_CARDS.find(
                (card) => card.commandName === "unfoldAll",
            )?.drawnWhenTheCellIsFolded,
        ).toBe(true);
    });
});
