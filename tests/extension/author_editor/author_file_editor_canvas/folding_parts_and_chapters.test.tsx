import * as Vitest from "vitest";
import type * as Cell from "authordoc/storydoc/cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("folding a part or a chapter", () => {
    function story(folded: Record<string, boolean>): Cell.Cell[] {
        return [
            new PartCell.PartCell("", "", folded.p1 ?? false, "p1"),
            new ChapterCell.ChapterCell("", "", folded.c1 ?? false, "c1"),
            new MarkdownCell.MarkdownCell("one", false, "m1"),
            new ChapterCell.ChapterCell("", "", folded.c2 ?? false, "c2"),
            new MarkdownCell.MarkdownCell("two", false, "m2"),
            new PartCell.PartCell("", "", folded.p2 ?? false, "p2"),
            new MarkdownCell.MarkdownCell("three", false, "m3"),
        ];
    }

    const CELL_KINDS: CanvasTestHarness.CellDrawings = {
        part: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        chapter: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        markdown: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
    };

    async function cellsDrawn(
        folded: Record<string, boolean>,
    ): Promise<(string | null)[]> {
        await CanvasTestHarness.mountCanvas({
            cells: story(folded),
            cellDrawings: CELL_KINDS,
        });
        return [...document.querySelectorAll("li[data-cell-id]")].map((drawn) =>
            drawn.getAttribute("data-cell-id"),
        );
    }

    Vitest.it("draws every cell while nothing is folded", async () => {
        Vitest.expect(await cellsDrawn({})).toEqual([
            "p1",
            "c1",
            "m1",
            "c2",
            "m2",
            "p2",
            "m3",
        ]);
    });

    Vitest.it(
        "folds every chapter of a part away, up to the next part",
        async () => {
            Vitest.expect(await cellsDrawn({ p1: true })).toEqual([
                "p1",
                "p2",
                "m3",
            ]);
        },
    );

    Vitest.it(
        "folds the prose under a chapter away, up to the next chapter",
        async () => {
            Vitest.expect(await cellsDrawn({ c1: true })).toEqual([
                "p1",
                "c1",
                "c2",
                "m2",
                "p2",
                "m3",
            ]);
        },
    );

    Vitest.it(
        "folds the prose under the last part away, to the end",
        async () => {
            Vitest.expect(await cellsDrawn({ p2: true })).toEqual([
                "p1",
                "c1",
                "m1",
                "c2",
                "m2",
                "p2",
            ]);
        },
    );

    Vitest.it(
        "keeps a chapter of a folded part folded away, whatever the chapter says",
        async () => {
            Vitest.expect(await cellsDrawn({ p1: true, c1: false })).toEqual([
                "p1",
                "p2",
                "m3",
            ]);
        },
    );
});
