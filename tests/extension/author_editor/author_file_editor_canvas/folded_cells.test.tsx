import * as Vitest from "vitest";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("a folded cell", () => {
    Vitest.it("is drawn folded, also when it is suggested", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("one"),
                new MarkdownCell.MarkdownCell("two", true, null, "two"),
                new MarkdownCell.MarkdownCell("three", true, null, "three"),
            ],
            suggestions: [CanvasTestHarness.suggestionThatFolds("three")],
        });

        Vitest.expect(
            CanvasTestHarness.listItems().map((item) =>
                item.classList.contains("author-file-editor-cell-folded"),
            ),
        ).toEqual([false, false, true, true]);
    });
});
