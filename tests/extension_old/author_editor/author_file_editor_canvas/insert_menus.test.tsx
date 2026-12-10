import * as Vitest from "vitest";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("where the insert menus go", () => {
    Vitest.it(
        "puts one above the first cell when the document is empty",
        async () => {
            await CanvasTestHarness.mountCanvas({ cells: [] });
            Vitest.expect(CanvasTestHarness.insertMenus()).toHaveLength(1);
        },
    );

    Vitest.it(
        "puts one above the first cell and one below every cell",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one"),
                    CanvasTestHarness.markdownCell("two"),
                ],
            });
            Vitest.expect(CanvasTestHarness.insertMenus()).toHaveLength(3);
        },
    );

    Vitest.it("draws the first menu before any cell", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [CanvasTestHarness.markdownCell("one")],
        });
        const first = CanvasTestHarness.listItems()[0];
        Vitest.expect(
            first.querySelector(".author-file-editor-insert-cell-menu"),
        ).not.toBeNull();
        Vitest.expect(first.querySelector(".test-cell")).toBeNull();
    });

    Vitest.it(
        "draws every other menu after the cell it belongs to",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one"),
                    CanvasTestHarness.markdownCell("two"),
                ],
            });
            for (const item of CanvasTestHarness.listItems().slice(1)) {
                const children = [...item.children];
                Vitest.expect(children[0].className).toBe("test-cell");
                Vitest.expect(children[1].firstElementChild?.className).toBe(
                    "author-file-editor-insert-cell-menu",
                );
            }
        },
    );

    Vitest.it("gives a cell it cannot render no menu of its own", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("kept"),
                new ChapterCell.ChapterCell("", "", false, "c1"),
            ],
        });
        Vitest.expect(CanvasTestHarness.insertMenus()).toHaveLength(2);
    });

    Vitest.it(
        "draws no menu at all until the host has sent the insert command",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [CanvasTestHarness.markdownCell("one")],
                commands: [],
            });
            Vitest.expect(CanvasTestHarness.insertMenus()).toHaveLength(0);
        },
    );
});
