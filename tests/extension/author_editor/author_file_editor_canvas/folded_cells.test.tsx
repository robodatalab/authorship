import * as Vitest from "vitest";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("a folded cell", () => {
    Vitest.it("is drawn folded, also when it is suggested", async () => {
        const three = CanvasTestHarness.markdownCell("three");
        three.startSuggestion();
        three.setFolded(true);
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("one"),
                new MarkdownCell.MarkdownCell("two", true, "two"),
                three,
            ],
        });

        Vitest.expect(
            CanvasTestHarness.listItems().map((item) =>
                item.classList.contains("author-file-editor-cell-folded"),
            ),
        ).toEqual([false, false, true, true]);
    });
});
