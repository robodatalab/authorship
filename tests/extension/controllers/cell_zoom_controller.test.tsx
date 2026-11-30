import { afterEach, describe, expect, it, vi } from "vitest";

import { CellZoomController } from "../../../extension/webview/controllers/cell_zoom_controller";
import type {
    LocateableCells,
    LocateableText,
    Scrollable,
} from "../../../extension/webview/controllers/cell_zoom_controller";
import { MarkdownEditor } from "../../../extension/webview/markdown/MarkdownEditor";
import { PlotCell } from "authordoc/cells/plot_cell";
import {
    click,
    markdownCell,
    mountCanvas,
} from "../author_editor/author_file_editor_canvas/canvas_test_harness";

describe("CellZoomController.zoomOnCellText", () => {
    it("scrolls the scrollable of the render tree that contains the cell by the distance from it to the text, and leaves the other tree alone", () => {
        vi.useFakeTimers();
        const manuscriptScrolledBy: number[] = [];
        const metadataScrolledBy: number[] = [];
        const manuscriptCells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const manuscriptText: LocateableText = {
            locationOfRenderedText: () => 700,
        };
        const manuscriptScrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                manuscriptScrolledBy.push(distance);
            },
        };
        const metadataCells: LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const metadataText: LocateableText = {
            locationOfRenderedText: () => 300,
        };
        const metadataScrollable: Scrollable = {
            locationOnScreen: () => 40,
            scrollBy: (distance) => {
                metadataScrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("metadata", metadataCells);
        CellZoomController.registerLocateableText("metadata", metadataText);
        CellZoomController.registerScrollable("metadata", metadataScrollable);
        CellZoomController.registerLocateableCells(
            "manuscript",
            manuscriptCells,
        );
        CellZoomController.registerLocateableText("manuscript", manuscriptText);
        CellZoomController.registerScrollable(
            "manuscript",
            manuscriptScrollable,
        );

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("metadata");
        CellZoomController.unregisterLocateableText("metadata");
        CellZoomController.unregisterScrollable("metadata");
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect([manuscriptScrolledBy, metadataScrolledBy]).toEqual([[600], []]);
    });

    it("asks the locateable cells for the cell, and the locateable text for the span of the cell's text", () => {
        vi.useFakeTimers();
        const cellsAskedFor: string[] = [];
        const textAskedFor: unknown[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: (cellId) => {
                cellsAskedFor.push(cellId);
                return 500;
            },
        };
        const text: LocateableText = {
            locationOfRenderedText: (editorId, from, to) => {
                textAskedFor.push({ editorId, from, to });
                return 700;
            },
        };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: () => undefined,
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect([cellsAskedFor, textAskedFor]).toEqual([
            ["c1"],
            [{ editorId: "c1", from: 3, to: 9 }],
        ]);
    });

    it("waits until the text is rendered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const textLocations: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = {
            locationOfRenderedText: () => textLocations[0] ?? null,
        };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(500);
        textLocations.push(700);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([600]);
    });

    it("waits until the locateable cells of the render tree register", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(500);
        CellZoomController.registerLocateableCells("manuscript", cells);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([600]);
    });

    it("waits until the locateable text of the render tree registers", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(500);
        CellZoomController.registerLocateableText("manuscript", text);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([600]);
    });

    it("waits until the scrollable of the render tree registers", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(500);
        CellZoomController.registerScrollable("manuscript", scrollable);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([600]);
    });

    it("scrolls nothing after the locateable cells have unregistered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);
        CellZoomController.unregisterLocateableCells("manuscript");

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([]);
    });

    it("scrolls nothing after the locateable text has unregistered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);
        CellZoomController.unregisterLocateableText("manuscript");

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([]);
    });

    it("scrolls nothing after the scrollable has unregistered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);
        CellZoomController.unregisterScrollable("manuscript");

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");

        expect(scrolledBy).toEqual([]);
    });

    it("scrolls nothing for a cell that no render tree contains", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const text: LocateableText = { locationOfRenderedText: () => 700 };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerLocateableText("manuscript", text);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterLocateableText("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([]);
    });
});

describe("zooming on a cell's text in the canvas", () => {
    afterEach(() => vi.restoreAllMocks());

    it("scrolls the manuscript pane to a span of the text of a cell rendered there, and leaves the metadata pane alone", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 0, right: 60, top: 300, bottom: 318 },
        ] as unknown as DOMRectList);
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect",
        ).mockReturnValue({ top: 100 } as DOMRect);
        await mountCanvas({
            cells: [
                markdownCell("She saw the door.", "c1"),
                new PlotCell("Bell", [], [], "", false, null, "p1"),
            ],
            cellDrawings: {
                markdown: (cell) => (
                    <MarkdownEditor
                        cellId={cell.uniqueId}
                        markdown={cell.source}
                        onMarkdownCommitted={() => undefined}
                    />
                ),
                plot: (cell) => (
                    <div className="test-cell">{cell.uniqueId}</div>
                ),
            },
        });
        const manuscript = document.querySelector(
            ".author-file-editor-manuscript-pane > ul",
        )!;
        const metadata = document.querySelector(
            ".author-file-editor-metadata-pane > ul",
        )!;
        manuscript.scrollTop = 40;
        vi.useFakeTimers();

        CellZoomController.zoomOnCellText("c1", 12, 16);
        vi.advanceTimersByTime(100);
        vi.useRealTimers();

        expect([manuscript.scrollTop, metadata.scrollTop]).toEqual([240, 0]);
    });

    it("scrolls the metadata pane to a span of the text of a cell rendered there, and leaves the manuscript pane alone", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 0, right: 60, top: 300, bottom: 318 },
        ] as unknown as DOMRectList);
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect",
        ).mockReturnValue({ top: 100 } as DOMRect);
        await mountCanvas({
            cells: [
                markdownCell("one", "c2"),
                new PlotCell("Bell", [], [], "", false, null, "p2"),
            ],
            cellDrawings: {
                markdown: (cell) => (
                    <div className="test-cell">{cell.uniqueId}</div>
                ),
                plot: (cell) => (
                    <MarkdownEditor
                        cellId={cell.uniqueId}
                        markdown="She saw the door."
                        onMarkdownCommitted={() => undefined}
                    />
                ),
            },
        });
        const manuscript = document.querySelector(
            ".author-file-editor-manuscript-pane > ul",
        )!;
        const metadata = document.querySelector(
            ".author-file-editor-metadata-pane > ul",
        )!;
        vi.useFakeTimers();

        CellZoomController.zoomOnCellText("p2", 12, 16);
        vi.advanceTimersByTime(100);
        vi.useRealTimers();

        expect([metadata.scrollTop, manuscript.scrollTop]).toEqual([200, 0]);
    });

    it("scrolls the list the metadata pane renders after the author looked at the graph and came back", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 0, right: 60, top: 300, bottom: 318 },
        ] as unknown as DOMRectList);
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect",
        ).mockReturnValue({ top: 100 } as DOMRect);
        await mountCanvas({
            cells: [new PlotCell("Bell", [], [], "", false, null, "p3")],
            cellDrawings: {
                plot: (cell) => (
                    <MarkdownEditor
                        cellId={cell.uniqueId}
                        markdown="She saw the door."
                        onMarkdownCommitted={() => undefined}
                    />
                ),
            },
        });
        const tabs = [
            ...document.querySelectorAll(
                ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
            ),
        ];
        const graphTab = tabs.find((tab) => tab.textContent === "Graph")!;
        const metadataTab = tabs.find((tab) => tab.textContent === "Metadata")!;
        await click(graphTab);
        await click(metadataTab);
        const metadata = document.querySelector(
            ".author-file-editor-metadata-pane > ul",
        )!;
        vi.useFakeTimers();

        CellZoomController.zoomOnCellText("p3", 12, 16);
        vi.advanceTimersByTime(100);
        vi.useRealTimers();

        expect(metadata.scrollTop).toBe(200);
    });

    it("scrolls nothing for a cell the document does not hold", async () => {
        await mountCanvas({ cells: [markdownCell("one", "c4")] });
        const manuscript = document.querySelector(
            ".author-file-editor-manuscript-pane > ul",
        )!;
        manuscript.scrollTop = 40;
        vi.useFakeTimers();

        CellZoomController.zoomOnCellText("c9", 0, 3);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();

        expect(manuscript.scrollTop).toBe(40);
    });
});

describe("CellZoomController.zoomOnCell", () => {
    it("scrolls the scrollable of the render tree that has the cell by the distance from it to the cell, and leaves the other tree alone", () => {
        vi.useFakeTimers();
        const manuscriptScrolledBy: number[] = [];
        const metadataScrolledBy: number[] = [];
        const manuscriptCells: LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const manuscriptScrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                manuscriptScrolledBy.push(distance);
            },
        };
        const metadataCells: LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const metadataScrollable: Scrollable = {
            locationOnScreen: () => 40,
            scrollBy: (distance) => {
                metadataScrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("metadata", metadataCells);
        CellZoomController.registerScrollable("metadata", metadataScrollable);
        CellZoomController.registerLocateableCells(
            "manuscript",
            manuscriptCells,
        );
        CellZoomController.registerScrollable(
            "manuscript",
            manuscriptScrollable,
        );

        CellZoomController.zoomOnCell("c1");
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("metadata");
        CellZoomController.unregisterScrollable("metadata");
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect([manuscriptScrolledBy, metadataScrolledBy]).toEqual([[400], []]);
    });

    it("waits until the cell is rendered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cellLocations: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => cellLocations[0] ?? null,
        };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCell("c1");
        vi.advanceTimersByTime(500);
        cellLocations.push(500);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([400]);
    });

    it("scrolls nothing for a cell that no render tree has", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const scrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.registerLocateableCells("manuscript", cells);
        CellZoomController.registerScrollable("manuscript", scrollable);

        CellZoomController.zoomOnCell("c1");
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.unregisterLocateableCells("manuscript");
        CellZoomController.unregisterScrollable("manuscript");

        expect(scrolledBy).toEqual([]);
    });

    it("scrolls the pane of the canvas to a cell rendered there, and leaves the other pane alone", async () => {
        await mountCanvas({
            cells: [
                markdownCell("one", "c5"),
                markdownCell("two", "c6"),
                new PlotCell("Bell", [], [], "", false, null, "p5"),
            ],
        });
        const manuscript = document.querySelector(
            ".author-file-editor-manuscript-pane > ul",
        )!;
        const metadata = document.querySelector(
            ".author-file-editor-metadata-pane > ul",
        )!;
        const cell = document.querySelector('li[data-cell-id="c6"]')!;
        manuscript.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
        cell.getBoundingClientRect = () => ({ top: 700 }) as DOMRect;
        manuscript.scrollTop = 40;
        vi.useFakeTimers();

        CellZoomController.zoomOnCell("c6");
        vi.advanceTimersByTime(100);
        vi.useRealTimers();

        expect([manuscript.scrollTop, metadata.scrollTop]).toEqual([640, 0]);
    });
});
