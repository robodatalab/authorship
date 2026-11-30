import { describe, expect, it, vi } from "vitest";

import { CellZoomController } from "../../../extension/webview/controllers/cell_zoom_controller";
import type {
    LocateableCells,
    LocateableText,
    Scrollable,
} from "../../../extension/webview/controllers/cell_zoom_controller";

describe("CellZoomController.zoomOnCellText", () => {
    it("scrolls the scrollable of the render tree that contains the cell by the distance from it to the text, and leaves the other tree alone", () => {
        vi.useFakeTimers();
        const manuscriptScrolledBy: number[] = [];
        const metadataScrolledBy: number[] = [];
        const manuscriptCells: LocateableCells = { containsCell: () => true };
        const manuscriptText: LocateableText = {
            locationOfRenderedText: () => 700,
        };
        const manuscriptScrollable: Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                manuscriptScrolledBy.push(distance);
            },
        };
        const metadataCells: LocateableCells = { containsCell: () => false };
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
            containsCell: (cellId) => {
                cellsAskedFor.push(cellId);
                return true;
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => true };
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
        const cells: LocateableCells = { containsCell: () => false };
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
