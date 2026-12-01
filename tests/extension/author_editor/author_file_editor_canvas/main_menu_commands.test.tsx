import * as Vitest from "vitest";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("invoking a main menu command", () => {
    Vitest.it("asks for the command the button was drawn from", async () => {
        await CanvasTestHarness.mountCanvas({
            commands: [
                CanvasTestHarness.command("compile", "manuscript"),
                CanvasTestHarness.command("openAsText", "view"),
            ],
        });

        const buttons = document.querySelectorAll(
            ".author-file-editor-main-menu-tool",
        );
        await CanvasTestHarness.click(buttons[1]);

        Vitest.expect(CanvasTestHarness.posted).toEqual([
            {
                type: "invoke",
                commandName: "openAsText",
                commandArguments: {},
            },
        ]);
    });

    Vitest.it(
        "draws a button for every command that belongs in the menu",
        async () => {
            await CanvasTestHarness.mountCanvas({
                commands: [
                    CanvasTestHarness.command("compile", "manuscript"),
                    CanvasTestHarness.command("exportMarkdown", "transfer"),
                    CanvasTestHarness.command("openAsText", "view"),
                    CanvasTestHarness.command("deleteCell", "cell"),
                    CanvasTestHarness.INSERT_COMMAND,
                ],
            });
            Vitest.expect(
                document.querySelectorAll(".author-file-editor-main-menu-tool"),
            ).toHaveLength(3);
        },
    );

    Vitest.it(
        "leaves out the ones that run a kind of cell, since a cell draws those",
        async () => {
            await CanvasTestHarness.mountCanvas({
                commands: [
                    CanvasTestHarness.command("compile", "manuscript"),
                    {
                        ...CanvasTestHarness.command("writeBlurb", "run"),
                        runsCellsOfKind: "blurb",
                    },
                ],
            });
            Vitest.expect(
                document.querySelectorAll(".author-file-editor-main-menu-tool"),
            ).toHaveLength(1);
        },
    );

    Vitest.it(
        "shows Unfold all when every cell is folded, a suggested one among them, and Fold all otherwise",
        async () => {
            const foldAll = {
                ...CanvasTestHarness.command("foldAll", "fold"),
                drawnWhenTheCellIsFolded: false,
            };
            const unfoldAll = {
                ...CanvasTestHarness.command("unfoldAll", "fold"),
                drawnWhenTheCellIsFolded: true,
            };

            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one"),
                    CanvasTestHarness.markdownCell("two"),
                ],
                commands: [foldAll, unfoldAll],
            });
            Vitest.expect(
                document
                    .querySelector(".author-file-editor-main-menu-tool")
                    ?.getAttribute("title"),
            ).toBe("foldAll");

            await CanvasTestHarness.mountCanvas({
                cells: [
                    new MarkdownCell.MarkdownCell("one", true, null, "one"),
                    new MarkdownCell.MarkdownCell("two", true, null, "two"),
                ],
                suggestions: [CanvasTestHarness.suggestionThatFolds("two")],
                commands: [foldAll, unfoldAll],
            });
            Vitest.expect(
                document
                    .querySelector(".author-file-editor-main-menu-tool")
                    ?.getAttribute("title"),
            ).toBe("unfoldAll");
        },
    );

    Vitest.it(
        "draws the first of the pair while the cells disagree",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new MarkdownCell.MarkdownCell("one", true, null, "one"),
                    CanvasTestHarness.markdownCell("two"),
                ],
                commands: [
                    {
                        ...CanvasTestHarness.command("foldAll", "fold"),
                        drawnWhenTheCellIsFolded: false,
                    },
                    {
                        ...CanvasTestHarness.command("unfoldAll", "fold"),
                        drawnWhenTheCellIsFolded: true,
                    },
                ],
            });
            Vitest.expect(
                [
                    ...document.querySelectorAll(
                        ".author-file-editor-main-menu-tool",
                    ),
                ].map((tool) => tool.getAttribute("title")),
            ).toEqual(["foldAll"]);
        },
    );

    Vitest.it(
        "draws the first of the pair for a document with no cells in it",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [],
                commands: [
                    {
                        ...CanvasTestHarness.command("foldAll", "fold"),
                        drawnWhenTheCellIsFolded: false,
                    },
                    {
                        ...CanvasTestHarness.command("unfoldAll", "fold"),
                        drawnWhenTheCellIsFolded: true,
                    },
                ],
            });
            Vitest.expect(
                document
                    .querySelector(".author-file-editor-main-menu-tool")
                    ?.getAttribute("title"),
            ).toBe("foldAll");
        },
    );

    Vitest.it(
        "separates the categories with one divider between each",
        async () => {
            await CanvasTestHarness.mountCanvas({
                commands: [
                    CanvasTestHarness.command("compile", "manuscript"),
                    CanvasTestHarness.command("checkProse", "manuscript"),
                    CanvasTestHarness.command("exportMarkdown", "transfer"),
                    CanvasTestHarness.command("openAsText", "view"),
                ],
            });
            Vitest.expect(
                document.querySelectorAll(
                    ".author-file-editor-main-menu-divider",
                ),
            ).toHaveLength(2);
        },
    );
});
