import * as Vitest from "vitest";
import * as React from "react";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the part and the chapter the author is looking at", () => {
    const CELL_KINDS: CanvasTestHarness.CellDrawings = {
        part: () => <div className="test-cell" />,
        chapter: () => <div className="test-cell" />,
        markdown: () => <div className="test-cell" />,
    };

    let tellWhatIsInView: (entries: IntersectionObserverEntry[]) => void;

    class ObserverTheTestDrives {
        constructor(watch: IntersectionObserverCallback) {
            tellWhatIsInView = (entries) =>
                watch(entries, this as unknown as IntersectionObserver);
        }
        observe(): void {}
        disconnect(): void {}
    }

    async function scrolledTo(...cellIdsInView: string[]): Promise<void> {
        await React.act(async () => {
            tellWhatIsInView(
                cellIdsInView.map(
                    (cellId) =>
                        ({
                            target: document.querySelector(
                                `li[data-cell-id='${cellId}']`,
                            ),
                            isIntersecting: true,
                        }) as unknown as IntersectionObserverEntry,
                ),
            );
        });
    }

    function said(): string {
        return (
            document.querySelector(".author-file-editor-part-and-chapter-said")
                ?.textContent ?? ""
        );
    }

    async function mountTheStory(): Promise<void> {
        (globalThis as Record<string, unknown>).IntersectionObserver =
            ObserverTheTestDrives;
        await CanvasTestHarness.mountCanvas({
            cells: [
                new PartCell.PartCell("Book One", "", false, "p1"),
                new ChapterCell.ChapterCell("The Door", "", false, "c1"),
                new MarkdownCell.MarkdownCell("one", false, "m1"),
            ],
            cellDrawings: CELL_KINDS,
        });
    }

    Vitest.it(
        "names the chapter the prose in view stands in, not the part alone",
        async () => {
            await mountTheStory();

            await scrolledTo("p1", "c1", "m1");

            Vitest.expect(said()).toBe("Book One / The Door");
        },
    );

    Vitest.it(
        "names the part alone above the first chapter of it",
        async () => {
            await mountTheStory();

            await scrolledTo("p1");

            Vitest.expect(said()).toBe("Book One");
        },
    );
});
