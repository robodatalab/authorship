import { describe, expect, it } from "vitest";
import type { Cell } from "authordoc/cells/cell";
import { ChapterCell } from "authordoc/cells/chapter_cell";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import { PartCell } from "authordoc/cells/part_cell";
import { mountCanvas, type CellDrawings } from "./canvas_test_harness";

describe("folding a part or a chapter", () => {
    function story(folded: Record<string, boolean>): Cell[] {
        return [
            new PartCell("", "", folded.p1 ?? false, null, "p1"),
            new ChapterCell("", "", folded.c1 ?? false, null, "c1"),
            new MarkdownCell("one", false, null, "m1"),
            new ChapterCell("", "", folded.c2 ?? false, null, "c2"),
            new MarkdownCell("two", false, null, "m2"),
            new PartCell("", "", folded.p2 ?? false, null, "p2"),
            new MarkdownCell("three", false, null, "m3"),
        ];
    }

    const CELL_KINDS: CellDrawings = {
        part: (cell) => <div className="test-cell">{cell.source}</div>,
        chapter: (cell) => <div className="test-cell">{cell.source}</div>,
        markdown: (cell) => <div className="test-cell">{cell.source}</div>,
    };

    async function cellsDrawn(
        folded: Record<string, boolean>,
    ): Promise<(string | null)[]> {
        await mountCanvas({
            cells: story(folded),
            cellDrawings: CELL_KINDS,
        });
        return [...document.querySelectorAll("li[data-cell-id]")].map((drawn) =>
            drawn.getAttribute("data-cell-id"),
        );
    }

    it("draws every cell while nothing is folded", async () => {
        expect(await cellsDrawn({})).toEqual([
            "p1",
            "c1",
            "m1",
            "c2",
            "m2",
            "p2",
            "m3",
        ]);
    });

    it("folds every chapter of a part away, up to the next part", async () => {
        expect(await cellsDrawn({ p1: true })).toEqual(["p1", "p2", "m3"]);
    });

    it("folds the prose under a chapter away, up to the next chapter", async () => {
        expect(await cellsDrawn({ c1: true })).toEqual([
            "p1",
            "c1",
            "c2",
            "m2",
            "p2",
            "m3",
        ]);
    });

    it("folds the prose under the last part away, to the end", async () => {
        expect(await cellsDrawn({ p2: true })).toEqual([
            "p1",
            "c1",
            "m1",
            "c2",
            "m2",
            "p2",
        ]);
    });

    it("keeps a chapter of a folded part folded away, whatever the chapter says", async () => {
        expect(await cellsDrawn({ p1: true, c1: false })).toEqual([
            "p1",
            "p2",
            "m3",
        ]);
    });
});
