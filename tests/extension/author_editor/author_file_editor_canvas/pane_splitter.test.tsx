import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the splitter between them", () => {
    const DRAWN_BY_THEIR_IDS: CanvasTestHarness.CellDrawings = {
        markdown: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        plot: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        "salient-concept": (cell) => (
            <div className="test-cell">{cell.uniqueId}</div>
        ),
        character: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        place: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
    };

    Vitest.afterEach(() => vi.restoreAllMocks());

    function canvasDrawnFrom20To1020(): void {
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect",
        ).mockReturnValue({ left: 20, width: 1000 } as DOMRect);
    }

    async function drag(clientXs: number[]): Promise<void> {
        const splitter = document.querySelector('[role="separator"]')!;
        await React.act(async () => {
            splitter.dispatchEvent(
                new MouseEvent("pointerdown", { bubbles: true }),
            );
        });
        for (const clientX of clientXs) {
            await React.act(async () => {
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

    Vitest.it.each([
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
        await CanvasTestHarness.mountCanvas({
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });
        canvasDrawnFrom20To1020();

        await drag([clientX]);

        Vitest.expect(columns()).toBe(expected);
    });

    Vitest.it("stops resizing the panes once it is let go", async () => {
        await CanvasTestHarness.mountCanvas({
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });
        canvasDrawnFrom20To1020();
        await drag([320]);

        await React.act(async () => {
            document.dispatchEvent(new MouseEvent("pointerup"));
        });
        await React.act(async () => {
            document.dispatchEvent(
                new MouseEvent("pointermove", { clientX: 500 }),
            );
        });

        Vitest.expect(columns()).toBe("300px auto minmax(0, 1fr) auto");
    });

    Vitest.it(
        "leaves the panes as wide as they are drawn until it is dragged",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });

            Vitest.expect(columns()).toBe("");
        },
    );
});
