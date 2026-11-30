import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { mountCanvas, type CellDrawings } from "./canvas_test_harness";

describe("the splitter between them", () => {
    const DRAWN_BY_THEIR_IDS: CellDrawings = {
        markdown: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        plot: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        "salient-concept": (cell) => (
            <div className="test-cell">{cell.uniqueId}</div>
        ),
        character: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        place: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
    };

    afterEach(() => vi.restoreAllMocks());

    function canvasDrawnFrom20To1020(): void {
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect",
        ).mockReturnValue({ left: 20, width: 1000 } as DOMRect);
    }

    async function drag(clientXs: number[]): Promise<void> {
        const splitter = document.querySelector('[role="separator"]')!;
        await act(async () => {
            splitter.dispatchEvent(
                new MouseEvent("pointerdown", { bubbles: true }),
            );
        });
        for (const clientX of clientXs) {
            await act(async () => {
                document.dispatchEvent(
                    new MouseEvent("pointermove", { clientX }),
                );
            });
        }
    }

    function columns(): string {
        const canvas = document.querySelector<HTMLElement>(
            ".author-file-editor-canvas",
        )!;
        return canvas.style.gridTemplateColumns;
    }

    it.each([
        ["where it is dragged to", 320, "300px auto minmax(0, 1fr) auto"],
        [
            "no narrower than the narrowest pane",
            50,
            "160px auto minmax(0, 1fr) auto",
        ],
        [
            "no wider than leaves the manuscript the narrowest pane",
            1000,
            "840px auto minmax(0, 1fr) auto",
        ],
    ])("makes the metadata pane %s", async (_, clientX, expected) => {
        await mountCanvas({ cellDrawings: DRAWN_BY_THEIR_IDS });
        canvasDrawnFrom20To1020();

        await drag([clientX]);

        expect(columns()).toBe(expected);
    });

    it("stops resizing the panes once it is let go", async () => {
        await mountCanvas({ cellDrawings: DRAWN_BY_THEIR_IDS });
        canvasDrawnFrom20To1020();
        await drag([320]);

        await act(async () => {
            document.dispatchEvent(new MouseEvent("pointerup"));
        });
        await act(async () => {
            document.dispatchEvent(
                new MouseEvent("pointermove", { clientX: 500 }),
            );
        });

        expect(columns()).toBe("300px auto minmax(0, 1fr) auto");
    });

    it("leaves the panes as wide as they are drawn until it is dragged", async () => {
        await mountCanvas({ cellDrawings: DRAWN_BY_THEIR_IDS });

        expect(columns()).toBe("");
    });
});
