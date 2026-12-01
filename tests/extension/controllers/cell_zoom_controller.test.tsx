import * as Vitest from "vitest";
import { vi } from "vitest";

import * as CellZoomController from "../../../extension/webview/controllers/cell_zoom_controller";
import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";
import * as PlotCell from "authordoc/cells/plot_cell";
import * as CanvasTestHarness from "../author_editor/author_file_editor_canvas/canvas_test_harness";

Vitest.describe("CellZoomController.zoomOnCellText", () => {
    Vitest.it(
        "scrolls the scrollable of the render tree that contains the cell by the distance from it to the text, and leaves the other tree alone",
        () => {
            vi.useFakeTimers();
            const manuscriptScrolledBy: number[] = [];
            const metadataScrolledBy: number[] = [];
            const manuscriptCells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => 500,
            };
            const manuscriptText: CellZoomController.LocateableText = {
                locationOfRenderedText: () => 700,
            };
            const manuscriptScrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    manuscriptScrolledBy.push(distance);
                },
            };
            const metadataCells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => null,
            };
            const metadataText: CellZoomController.LocateableText = {
                locationOfRenderedText: () => 300,
            };
            const metadataScrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 40,
                scrollBy: (distance) => {
                    metadataScrolledBy.push(distance);
                },
            };
            CellZoomController.CellZoomController.registerLocateableCells(
                "metadata",
                metadataCells,
            );
            CellZoomController.CellZoomController.registerLocateableText(
                "metadata",
                metadataText,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "metadata",
                metadataScrollable,
            );
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                manuscriptCells,
            );
            CellZoomController.CellZoomController.registerLocateableText(
                "manuscript",
                manuscriptText,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                manuscriptScrollable,
            );

            CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "metadata",
            );
            CellZoomController.CellZoomController.unregisterLocateableText(
                "metadata",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "metadata",
            );
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterLocateableText(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect([manuscriptScrolledBy, metadataScrolledBy]).toEqual([
                [600],
                [],
            ]);
        },
    );

    Vitest.it(
        "asks the locateable cells for the cell, and the locateable text for the span of the cell's text",
        () => {
            vi.useFakeTimers();
            const cellsAskedFor: string[] = [];
            const textAskedFor: unknown[] = [];
            const cells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: (cellId) => {
                    cellsAskedFor.push(cellId);
                    return 500;
                },
            };
            const text: CellZoomController.LocateableText = {
                locationOfRenderedText: (editorId, from, to) => {
                    textAskedFor.push({ editorId, from, to });
                    return 700;
                },
            };
            const scrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: () => undefined,
            };
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            CellZoomController.CellZoomController.registerLocateableText(
                "manuscript",
                text,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterLocateableText(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect([cellsAskedFor, textAskedFor]).toEqual([
                ["c1"],
                [{ editorId: "c1", from: 3, to: 9 }],
            ]);
        },
    );

    Vitest.it("zooms on the cell when its text cannot be located", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: CellZoomController.LocateableText = {
            locationOfRenderedText: () => null,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerLocateableText(
            "manuscript",
            text,
        );
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );

        CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterLocateableText(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([400]);
    });

    Vitest.it(
        "waits until the locateable cells of the render tree register",
        () => {
            vi.useFakeTimers();
            const scrolledBy: number[] = [];
            const cells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => 500,
            };
            const text: CellZoomController.LocateableText = {
                locationOfRenderedText: () => 700,
            };
            const scrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            CellZoomController.CellZoomController.registerLocateableText(
                "manuscript",
                text,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
            vi.advanceTimersByTime(500);
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            vi.advanceTimersByTime(500);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterLocateableText(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect(scrolledBy).toEqual([600]);
        },
    );

    Vitest.it(
        "zooms on the cell when the render tree has no locateable text",
        () => {
            vi.useFakeTimers();
            const scrolledBy: number[] = [];
            const cells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => 500,
            };
            const scrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect(scrolledBy).toEqual([400]);
        },
    );

    Vitest.it("waits until the scrollable of the render tree registers", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: CellZoomController.LocateableText = {
            locationOfRenderedText: () => 700,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerLocateableText(
            "manuscript",
            text,
        );

        CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(500);
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterLocateableText(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([600]);
    });

    Vitest.it(
        "scrolls nothing after the locateable cells have unregistered",
        () => {
            vi.useFakeTimers();
            const scrolledBy: number[] = [];
            const cells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => 500,
            };
            const text: CellZoomController.LocateableText = {
                locationOfRenderedText: () => 700,
            };
            const scrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            CellZoomController.CellZoomController.registerLocateableText(
                "manuscript",
                text,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );

            CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableText(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect(scrolledBy).toEqual([]);
        },
    );

    Vitest.it("scrolls nothing after the scrollable has unregistered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => 500,
        };
        const text: CellZoomController.LocateableText = {
            locationOfRenderedText: () => 700,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerLocateableText(
            "manuscript",
            text,
        );
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterLocateableText(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([]);
    });

    Vitest.it("scrolls nothing for a cell that no render tree contains", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const text: CellZoomController.LocateableText = {
            locationOfRenderedText: () => 700,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerLocateableText(
            "manuscript",
            text,
        );
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );

        CellZoomController.CellZoomController.zoomOnCellText("c1", 3, 9);
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterLocateableText(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([]);
    });
});

Vitest.describe("zooming on a cell's text in the canvas", () => {
    Vitest.afterEach(() => vi.restoreAllMocks());

    Vitest.it(
        "scrolls the manuscript pane to a span of the text of a cell rendered there, and leaves the metadata pane alone",
        async () => {
            vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
                { left: 0, right: 60, top: 300, bottom: 318 },
            ] as unknown as DOMRectList);
            vi.spyOn(
                HTMLElement.prototype,
                "getBoundingClientRect",
            ).mockReturnValue({ top: 100 } as DOMRect);
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("She saw the door.", "c1"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p1",
                    ),
                ],
                cellDrawings: {
                    markdown: (cell) => (
                        <MarkdownEditor.MarkdownEditor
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

            CellZoomController.CellZoomController.zoomOnCellText("c1", 12, 16);
            vi.advanceTimersByTime(100);
            vi.useRealTimers();

            Vitest.expect([manuscript.scrollTop, metadata.scrollTop]).toEqual([
                240, 0,
            ]);
        },
    );

    Vitest.it(
        "scrolls the metadata pane to a span of the text of a cell rendered there, and leaves the manuscript pane alone",
        async () => {
            vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
                { left: 0, right: 60, top: 300, bottom: 318 },
            ] as unknown as DOMRectList);
            vi.spyOn(
                HTMLElement.prototype,
                "getBoundingClientRect",
            ).mockReturnValue({ top: 100 } as DOMRect);
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one", "c2"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p2",
                    ),
                ],
                cellDrawings: {
                    markdown: (cell) => (
                        <div className="test-cell">{cell.uniqueId}</div>
                    ),
                    plot: (cell) => (
                        <MarkdownEditor.MarkdownEditor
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

            CellZoomController.CellZoomController.zoomOnCellText("p2", 12, 16);
            vi.advanceTimersByTime(100);
            vi.useRealTimers();

            Vitest.expect([metadata.scrollTop, manuscript.scrollTop]).toEqual([
                200, 0,
            ]);
        },
    );

    Vitest.it(
        "scrolls the list the metadata pane renders after the author looked at the graph and came back",
        async () => {
            vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
                { left: 0, right: 60, top: 300, bottom: 318 },
            ] as unknown as DOMRectList);
            vi.spyOn(
                HTMLElement.prototype,
                "getBoundingClientRect",
            ).mockReturnValue({ top: 100 } as DOMRect);
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p3",
                    ),
                ],
                cellDrawings: {
                    plot: (cell) => (
                        <MarkdownEditor.MarkdownEditor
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
            const metadataTab = tabs.find(
                (tab) => tab.textContent === "Metadata",
            )!;
            await CanvasTestHarness.click(graphTab);
            await CanvasTestHarness.click(metadataTab);
            const metadata = document.querySelector(
                ".author-file-editor-metadata-pane > ul",
            )!;
            vi.useFakeTimers();

            CellZoomController.CellZoomController.zoomOnCellText("p3", 12, 16);
            vi.advanceTimersByTime(100);
            vi.useRealTimers();

            Vitest.expect(metadata.scrollTop).toBe(200);
        },
    );

    Vitest.it(
        "scrolls the pane to the cell when the cell renders no text that can be located",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one", "c7"),
                    CanvasTestHarness.markdownCell("two", "c8"),
                ],
            });
            const manuscript = document.querySelector(
                ".author-file-editor-manuscript-pane > ul",
            )!;
            const cell = document.querySelector('li[data-cell-id="c8"]')!;
            manuscript.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
            cell.getBoundingClientRect = () => ({ top: 700 }) as DOMRect;
            manuscript.scrollTop = 40;
            vi.useFakeTimers();

            CellZoomController.CellZoomController.zoomOnCellText("c8", 0, 3);
            vi.advanceTimersByTime(100);
            vi.useRealTimers();

            Vitest.expect(manuscript.scrollTop).toBe(640);
        },
    );

    Vitest.it(
        "scrolls nothing for a cell the document does not hold",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [CanvasTestHarness.markdownCell("one", "c4")],
            });
            const manuscript = document.querySelector(
                ".author-file-editor-manuscript-pane > ul",
            )!;
            manuscript.scrollTop = 40;
            vi.useFakeTimers();

            CellZoomController.CellZoomController.zoomOnCellText("c9", 0, 3);
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();

            Vitest.expect(manuscript.scrollTop).toBe(40);
        },
    );
});

Vitest.describe("CellZoomController.zoomOnCell", () => {
    Vitest.it(
        "scrolls the scrollable of the render tree that has the cell by the distance from it to the cell, and leaves the other tree alone",
        () => {
            vi.useFakeTimers();
            const manuscriptScrolledBy: number[] = [];
            const metadataScrolledBy: number[] = [];
            const manuscriptCells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => 500,
            };
            const manuscriptScrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    manuscriptScrolledBy.push(distance);
                },
            };
            const metadataCells: CellZoomController.LocateableCells = {
                locationOfRenderedCell: () => null,
            };
            const metadataScrollable: CellZoomController.Scrollable = {
                locationOnScreen: () => 40,
                scrollBy: (distance) => {
                    metadataScrolledBy.push(distance);
                },
            };
            CellZoomController.CellZoomController.registerLocateableCells(
                "metadata",
                metadataCells,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "metadata",
                metadataScrollable,
            );
            CellZoomController.CellZoomController.registerLocateableCells(
                "manuscript",
                manuscriptCells,
            );
            CellZoomController.CellZoomController.registerScrollable(
                "manuscript",
                manuscriptScrollable,
            );

            CellZoomController.CellZoomController.zoomOnCell("c1");
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "metadata",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "metadata",
            );
            CellZoomController.CellZoomController.unregisterLocateableCells(
                "manuscript",
            );
            CellZoomController.CellZoomController.unregisterScrollable(
                "manuscript",
            );

            Vitest.expect([manuscriptScrolledBy, metadataScrolledBy]).toEqual([
                [400],
                [],
            ]);
        },
    );

    Vitest.it("waits until the cell is rendered", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cellLocations: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => cellLocations[0] ?? null,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );

        CellZoomController.CellZoomController.zoomOnCell("c1");
        vi.advanceTimersByTime(500);
        cellLocations.push(500);
        vi.advanceTimersByTime(500);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([400]);
    });

    Vitest.it("scrolls nothing for a cell that no render tree has", () => {
        vi.useFakeTimers();
        const scrolledBy: number[] = [];
        const cells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: () => null,
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => 100,
            scrollBy: (distance) => {
                scrolledBy.push(distance);
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            "manuscript",
            cells,
        );
        CellZoomController.CellZoomController.registerScrollable(
            "manuscript",
            scrollable,
        );

        CellZoomController.CellZoomController.zoomOnCell("c1");
        vi.advanceTimersByTime(5000);
        vi.useRealTimers();
        CellZoomController.CellZoomController.unregisterLocateableCells(
            "manuscript",
        );
        CellZoomController.CellZoomController.unregisterScrollable(
            "manuscript",
        );

        Vitest.expect(scrolledBy).toEqual([]);
    });

    Vitest.it(
        "scrolls the pane of the canvas to a cell rendered there, and leaves the other pane alone",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one", "c5"),
                    CanvasTestHarness.markdownCell("two", "c6"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p5",
                    ),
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

            CellZoomController.CellZoomController.zoomOnCell("c6");
            vi.advanceTimersByTime(100);
            vi.useRealTimers();

            Vitest.expect([manuscript.scrollTop, metadata.scrollTop]).toEqual([
                640, 0,
            ]);
        },
    );
});
