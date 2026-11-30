import { describe, expect, it } from "vitest";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import {
    markdownCell,
    suggestionThatFolds,
    mountCanvas,
    listItems,
} from "./canvas_test_harness";

describe("a folded cell", () => {
    it("is drawn folded, also when it is suggested", async () => {
        await mountCanvas({
            cells: [
                markdownCell("one"),
                new MarkdownCell("two", true, null, "two"),
                new MarkdownCell("three", true, null, "three"),
            ],
            suggestions: [suggestionThatFolds("three")],
        });

        expect(
            listItems().map((item) =>
                item.classList.contains("author-file-editor-cell-folded"),
            ),
        ).toEqual([false, false, true, true]);
    });
});
