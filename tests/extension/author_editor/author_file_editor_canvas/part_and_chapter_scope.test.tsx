import * as Vitest from "vitest";
import * as AboutCell from "authordoc/cells/about_cell";
import type * as Cell from "authordoc/cells/cell";
import * as ChapterCell from "authordoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as PartCell from "authordoc/cells/part_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the scope of a part and of a chapter", () => {
    const CELL_KINDS: CanvasTestHarness.CellDrawings = {
        part: () => <div className="test-cell" />,
        chapter: () => <div className="test-cell" />,
        markdown: () => <div className="test-cell" />,
    };

    async function mountStory(cells: Cell.Cell[]): Promise<void> {
        await CanvasTestHarness.mountCanvas({
            cells,
            cellDrawings: CELL_KINDS,
        });
    }

    function cellsWithin(scope: string): string[] {
        return [
            ...document.querySelectorAll(`.${scope} > li[data-cell-id]`),
        ].map((drawn) => drawn.getAttribute("data-cell-id") ?? "");
    }

    Vitest.it(
        "draws a chapter inside the scope of its part, and the prose inside the chapter's",
        async () => {
            await mountStory([
                new PartCell.PartCell("", "", false, null, "p1"),
                new ChapterCell.ChapterCell("", "", false, null, "c1"),
                new MarkdownCell.MarkdownCell("one", false, null, "m1"),
            ]);

            Vitest.expect(cellsWithin("author-file-editor-part-scope")).toEqual(
                ["c1"],
            );
            Vitest.expect(
                cellsWithin("author-file-editor-chapter-scope"),
            ).toEqual(["m1"]);
        },
    );

    Vitest.it(
        "holds every kind of section inside the chapter it stands in",
        async () => {
            await mountStory([
                new ChapterCell.ChapterCell("", "", false, null, "c1"),
                new MarkdownCell.MarkdownCell("one", false, null, "m1"),
                new PartCell.PartCell("", "", false, null, "p1"),
            ]);

            Vitest.expect(
                cellsWithin("author-file-editor-chapter-scope"),
            ).toEqual(["m1"]);
            Vitest.expect(
                CanvasTestHarness.listItems().map((item) =>
                    item.getAttribute("data-cell-id"),
                ),
            ).toEqual([null, "c1", "p1"]);
        },
    );

    Vitest.it(
        "leaves what stands before any part or chapter at the top",
        async () => {
            await mountStory([
                new MarkdownCell.MarkdownCell("front", false, null, "m0"),
                new PartCell.PartCell("", "", false, null, "p1"),
                new MarkdownCell.MarkdownCell("under", false, null, "m1"),
            ]);

            Vitest.expect(
                CanvasTestHarness.listItems().map((item) =>
                    item.getAttribute("data-cell-id"),
                ),
            ).toEqual([null, "m0", "p1"]);
            Vitest.expect(cellsWithin("author-file-editor-part-scope")).toEqual(
                ["m1"],
            );
        },
    );

    Vitest.it(
        "ends the part and the chapter where a page outside the story stands",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new PartCell.PartCell("", "", false, null, "p1"),
                    new ChapterCell.ChapterCell("", "", false, null, "c1"),
                    new MarkdownCell.MarkdownCell("one", false, null, "m1"),
                    new AboutCell.AboutCell(
                        "",
                        "",
                        "",
                        "",
                        "",
                        false,
                        null,
                        "a1",
                    ),
                    new MarkdownCell.MarkdownCell("beside", false, null, "m2"),
                ],
                cellDrawings: {
                    ...CELL_KINDS,
                    about: () => <div className="test-cell" />,
                },
            });

            Vitest.expect(
                CanvasTestHarness.listItems().map((item) =>
                    item.getAttribute("data-cell-id"),
                ),
            ).toEqual([null, "p1", "a1", "m2"]);
            Vitest.expect(
                cellsWithin("author-file-editor-chapter-scope"),
            ).toEqual(["m1"]);
        },
    );

    Vitest.it(
        "marks the end of the line of a section nothing of its kind follows",
        async () => {
            await mountStory([
                new PartCell.PartCell("", "", false, null, "p1"),
                new ChapterCell.ChapterCell("", "", false, null, "c1"),
                new ChapterCell.ChapterCell("", "", false, null, "c2"),
            ]);

            const scopes = [
                ...document.querySelectorAll("ul[class*='-scope']"),
            ].map((scope) =>
                scope.classList.contains("author-file-editor-scope-ends"),
            );
            Vitest.expect(scopes).toEqual([true, false, true]);
        },
    );

    Vitest.it(
        "inserts past the contents a folded section holds, not in front of them",
        async () => {
            await mountStory([
                new ChapterCell.ChapterCell("", "", true, null, "c1"),
                new MarkdownCell.MarkdownCell("one", false, null, "m1"),
                new ChapterCell.ChapterCell("", "", false, null, "c2"),
            ]);

            const menu = document.querySelector(
                "li[data-cell-id='c1'] > .author-file-editor-cell-drop-zone > .author-file-editor-insert-cell-menu",
            )!;
            Vitest.expect(menu).not.toBeNull();
            await CanvasTestHarness.click(menu.querySelector("button")!);

            Vitest.expect(
                CanvasTestHarness.posted[0].commandArguments.beforeCellId,
            ).toBe("c2");
        },
    );

    Vitest.it(
        "opens the scope with the menu that inserts before the section's first cell",
        async () => {
            await mountStory([
                new PartCell.PartCell("", "", false, null, "p1"),
                new MarkdownCell.MarkdownCell("one", false, null, "m1"),
            ]);

            const menu = document.querySelector(
                ".author-file-editor-part-scope > li > .author-file-editor-cell-drop-zone > .author-file-editor-insert-cell-menu",
            )!;
            await CanvasTestHarness.click(menu.querySelector("button")!);

            Vitest.expect(
                CanvasTestHarness.posted[0].commandArguments.beforeCellId,
            ).toBe("m1");
        },
    );
});
