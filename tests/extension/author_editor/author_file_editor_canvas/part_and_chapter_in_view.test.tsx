import { describe, expect, it } from "vitest";
import { act } from "react";
import { ChapterCell } from "authordoc/cells/chapter_cell";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import { PartCell } from "authordoc/cells/part_cell";
import { mountCanvas, type CellDrawings } from "./canvas_test_harness";

describe("the part and the chapter the author is looking at", () => {
    const CELL_KINDS: CellDrawings = {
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
        await act(async () => {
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
        await mountCanvas({
            cells: [
                new PartCell("Book One", "", false, null, "p1"),
                new ChapterCell("The Door", "", false, null, "c1"),
                new MarkdownCell("one", false, null, "m1"),
            ],
            cellDrawings: CELL_KINDS,
        });
    }

    it("names the chapter the prose in view stands in, not the part alone", async () => {
        await mountTheStory();

        await scrolledTo("p1", "c1", "m1");

        expect(said()).toBe("Book One / The Door");
    });

    it("names the part alone above the first chapter of it", async () => {
        await mountTheStory();

        await scrolledTo("p1");

        expect(said()).toBe("Book One");
    });
});
