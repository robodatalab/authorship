import { describe, expect, it } from "vitest";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import {
    markdownCell,
    suggestionThatFolds,
    command,
    mountCanvas,
    click,
    posted,
    INSERT_COMMAND,
} from "./canvas_test_harness";

describe("invoking a main menu command", () => {
    it("asks for the command the button was drawn from", async () => {
        await mountCanvas({
            commands: [
                command("compile", "manuscript"),
                command("openAsText", "view"),
            ],
        });

        const buttons = document.querySelectorAll(
            ".author-file-editor-main-menu-tool",
        );
        await click(buttons[1]);

        expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "openAsText",
                commandArguments: {},
            },
        ]);
    });

    it("draws a button for every command that belongs in the menu", async () => {
        await mountCanvas({
            commands: [
                command("compile", "manuscript"),
                command("exportMarkdown", "transfer"),
                command("openAsText", "view"),
                command("deleteCell", "cell"),
                INSERT_COMMAND,
            ],
        });
        expect(
            document.querySelectorAll(".author-file-editor-main-menu-tool"),
        ).toHaveLength(3);
    });

    it("leaves out the ones that run a kind of cell, since a cell draws those", async () => {
        await mountCanvas({
            commands: [
                command("compile", "manuscript"),
                { ...command("writeBlurb", "run"), runsCellsOfKind: "blurb" },
            ],
        });
        expect(
            document.querySelectorAll(".author-file-editor-main-menu-tool"),
        ).toHaveLength(1);
    });

    it("shows Unfold all when every cell is folded, a suggested one among them, and Fold all otherwise", async () => {
        const foldAll = {
            ...command("foldAll", "fold"),
            drawnWhenTheCellIsFolded: false,
        };
        const unfoldAll = {
            ...command("unfoldAll", "fold"),
            drawnWhenTheCellIsFolded: true,
        };

        await mountCanvas({
            cells: [markdownCell("one"), markdownCell("two")],
            commands: [foldAll, unfoldAll],
        });
        expect(
            document
                .querySelector(".author-file-editor-main-menu-tool")
                ?.getAttribute("title"),
        ).toBe("foldAll");

        await mountCanvas({
            cells: [
                new MarkdownCell("one", true, null, "one"),
                new MarkdownCell("two", true, null, "two"),
            ],
            suggestions: [suggestionThatFolds("two")],
            commands: [foldAll, unfoldAll],
        });
        expect(
            document
                .querySelector(".author-file-editor-main-menu-tool")
                ?.getAttribute("title"),
        ).toBe("unfoldAll");
    });

    it("draws the first of the pair while the cells disagree", async () => {
        await mountCanvas({
            cells: [
                new MarkdownCell("one", true, null, "one"),
                markdownCell("two"),
            ],
            commands: [
                {
                    ...command("foldAll", "fold"),
                    drawnWhenTheCellIsFolded: false,
                },
                {
                    ...command("unfoldAll", "fold"),
                    drawnWhenTheCellIsFolded: true,
                },
            ],
        });
        expect(
            [
                ...document.querySelectorAll(
                    ".author-file-editor-main-menu-tool",
                ),
            ].map((tool) => tool.getAttribute("title")),
        ).toEqual(["foldAll"]);
    });

    it("draws the first of the pair for a document with no cells in it", async () => {
        await mountCanvas({
            cells: [],
            commands: [
                {
                    ...command("foldAll", "fold"),
                    drawnWhenTheCellIsFolded: false,
                },
                {
                    ...command("unfoldAll", "fold"),
                    drawnWhenTheCellIsFolded: true,
                },
            ],
        });
        expect(
            document
                .querySelector(".author-file-editor-main-menu-tool")
                ?.getAttribute("title"),
        ).toBe("foldAll");
    });

    it("separates the categories with one divider between each", async () => {
        await mountCanvas({
            commands: [
                command("compile", "manuscript"),
                command("checkProse", "manuscript"),
                command("exportMarkdown", "transfer"),
                command("openAsText", "view"),
            ],
        });
        expect(
            document.querySelectorAll(".author-file-editor-main-menu-divider"),
        ).toHaveLength(2);
    });
});
