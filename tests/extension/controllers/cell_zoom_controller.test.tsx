import * as Vitest from "vitest";
import { vi } from "vitest";

import * as ComponentZoomController from "../../../extension/webview/view_controllers/component_zoom_controller";
import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CanvasTestHarness from "../author_editor/author_file_editor_canvas/canvas_test_harness";

Vitest.describe("ComponentZoomController", () => {
    Vitest.beforeEach(() => {
        vi.useFakeTimers();
    });

    Vitest.afterEach(() => {
        vi.useRealTimers();
        ComponentZoomController.ComponentZoomController.unregisterLocateableCells(
            "metadata",
        );
        ComponentZoomController.ComponentZoomController.unregisterLocateableText(
            "metadata",
        );
        ComponentZoomController.ComponentZoomController.unregisterScrollable(
            "metadata",
        );
        ComponentZoomController.ComponentZoomController.unregisterLocateableCells(
            "manuscript",
        );
        ComponentZoomController.ComponentZoomController.unregisterLocateableText(
            "manuscript",
        );
        ComponentZoomController.ComponentZoomController.unregisterScrollable(
            "manuscript",
        );
    });

    Vitest.describe("zoomOnText", () => {
        Vitest.it(
            "scrolls the scrollable of the render tree that contains the cell by the distance from it to the text, and leaves the other tree alone",
            () => {
                const manuscriptScrolledBy: number[] = [];
                const metadataScrolledBy: number[] = [];
                const manuscriptCells: ComponentZoomController.LocateableComponent =
                    {
                        locationOfRenderedComponent: () => 500,
                    };
                const manuscriptText: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const manuscriptScrollable: ComponentZoomController.Scrollable =
                    {
                        locationOnScreen: () => 100,
                        scrollBy: (distance) => {
                            manuscriptScrolledBy.push(distance);
                        },
                    };
                const metadataCells: ComponentZoomController.LocateableComponent =
                    {
                        locationOfRenderedComponent: () => null,
                    };
                const metadataText: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 300,
                };
                const metadataScrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 40,
                    scrollBy: (distance) => {
                        metadataScrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "metadata",
                    metadataCells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "metadata",
                    metadataText,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "metadata",
                    metadataScrollable,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    manuscriptCells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    manuscriptText,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    manuscriptScrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect([
                    manuscriptScrolledBy,
                    metadataScrolledBy,
                ]).toEqual([[600], []]);
            },
        );

        Vitest.it(
            "asks the locateable cells for the cell, and the locateable text for the span of the cell's text",
            () => {
                const cellsAskedFor: string[] = [];
                const textAskedFor: unknown[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: (cellId) => {
                        cellsAskedFor.push(cellId);
                        return 500;
                    },
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: (editorId, from, to) => {
                        textAskedFor.push({ editorId, from, to });
                        return 700;
                    },
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: () => undefined,
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect([cellsAskedFor, textAskedFor]).toEqual([
                    ["c1"],
                    [{ editorId: "c1", from: 3, to: 9 }],
                ]);
            },
        );

        Vitest.it("zooms on the cell when its text cannot be located", () => {
            const scrolledBy: number[] = [];
            const cells: ComponentZoomController.LocateableComponent = {
                locationOfRenderedComponent: () => 500,
            };
            const text: ComponentZoomController.LocateableText = {
                locationOfRenderedText: () => null,
            };
            const scrollable: ComponentZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            ComponentZoomController.ComponentZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            ComponentZoomController.ComponentZoomController.registerLocateableText(
                "manuscript",
                text,
            );
            ComponentZoomController.ComponentZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            ComponentZoomController.ComponentZoomController.zoomOnText(
                "c1",
                3,
                9,
            );
            vi.advanceTimersByTime(5000);

            Vitest.expect(scrolledBy).toEqual([400]);
        });

        Vitest.it(
            "waits until the locateable cells of the render tree register",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => 500,
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(500);
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                vi.advanceTimersByTime(500);

                Vitest.expect(scrolledBy).toEqual([600]);
            },
        );

        Vitest.it(
            "zooms on the cell when the render tree has no locateable text",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => 500,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect(scrolledBy).toEqual([400]);
            },
        );

        Vitest.it(
            "waits until the scrollable of the render tree registers",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => 500,
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(500);
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );
                vi.advanceTimersByTime(500);

                Vitest.expect(scrolledBy).toEqual([600]);
            },
        );

        Vitest.it(
            "scrolls nothing after the locateable cells have unregistered",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => 500,
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );
                ComponentZoomController.ComponentZoomController.unregisterLocateableCells(
                    "manuscript",
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect(scrolledBy).toEqual([]);
            },
        );

        Vitest.it(
            "scrolls nothing after the scrollable has unregistered",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => 500,
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );
                ComponentZoomController.ComponentZoomController.unregisterScrollable(
                    "manuscript",
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect(scrolledBy).toEqual([]);
            },
        );

        Vitest.it(
            "scrolls nothing for a cell that no render tree contains",
            () => {
                const scrolledBy: number[] = [];
                const cells: ComponentZoomController.LocateableComponent = {
                    locationOfRenderedComponent: () => null,
                };
                const text: ComponentZoomController.LocateableText = {
                    locationOfRenderedText: () => 700,
                };
                const scrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 100,
                    scrollBy: (distance) => {
                        scrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    cells,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableText(
                    "manuscript",
                    text,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    scrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    3,
                    9,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect(scrolledBy).toEqual([]);
            },
        );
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
                        CanvasTestHarness.markdownCell(
                            "She saw the door.",
                            "c1",
                        ),
                        new PlotCell.PlotCell("Bell", [], [], "", false, "p1"),
                    ],
                    cellDrawings: {
                        markdown: (cell) => {
                            const markdownCell =
                                cell as MarkdownCell.MarkdownCell;
                            return (
                                <MarkdownEditor.MarkdownEditor
                                    id={markdownCell.uniqueId}
                                    disabled={true}
                                    markdown={markdownCell.markdownText}
                                />
                            );
                        },
                        plot: (cell) => (
                            <div className="test-cell">{cell.uniqueId}</div>
                        ),
                    },
                });
                const manuscript = document.querySelector(
                    "[aria-label='Manuscript'] > ul",
                )!;
                const metadata = document.querySelector(
                    "[aria-label='Metadata'] .tab-pane > ul",
                )!;
                manuscript.scrollTop = 40;

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c1",
                    12,
                    16,
                );
                vi.advanceTimersByTime(100);

                Vitest.expect([
                    manuscript.scrollTop,
                    metadata.scrollTop,
                ]).toEqual([240, 0]);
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
                        new PlotCell.PlotCell("Bell", [], [], "", false, "p2"),
                    ],
                    cellDrawings: {
                        markdown: (cell) => (
                            <div className="test-cell">{cell.uniqueId}</div>
                        ),
                        plot: (cell) => (
                            <MarkdownEditor.MarkdownEditor
                                id={cell.uniqueId}
                                disabled={true}
                                markdown="She saw the door."
                            />
                        ),
                    },
                });
                const manuscript = document.querySelector(
                    "[aria-label='Manuscript'] > ul",
                )!;
                const metadata = document.querySelector(
                    "[aria-label='Metadata'] .tab-pane > ul",
                )!;

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "p2",
                    12,
                    16,
                );
                vi.advanceTimersByTime(100);

                Vitest.expect([
                    metadata.scrollTop,
                    manuscript.scrollTop,
                ]).toEqual([200, 0]);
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
                        new PlotCell.PlotCell("Bell", [], [], "", false, "p3"),
                    ],
                    cellDrawings: {
                        plot: (cell) => (
                            <MarkdownEditor.MarkdownEditor
                                id={cell.uniqueId}
                                disabled={true}
                                markdown="She saw the door."
                            />
                        ),
                    },
                });
                const tabs = [
                    ...document.querySelectorAll(
                        "[aria-label='Metadata'] .nav-link",
                    ),
                ];
                const graphTab = tabs.find(
                    (tab) => tab.textContent === "Graph",
                )!;
                const metadataTab = tabs.find(
                    (tab) => tab.textContent === "Metadata",
                )!;
                await CanvasTestHarness.click(graphTab);
                await CanvasTestHarness.click(metadataTab);
                const metadata = document.querySelector(
                    "[aria-label='Metadata'] .tab-pane > ul",
                )!;

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "p3",
                    12,
                    16,
                );
                vi.advanceTimersByTime(100);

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
                    "[aria-label='Manuscript'] > ul",
                )!;
                const cell = document.querySelector('li[data-cell-id="c8"]')!;
                manuscript.getBoundingClientRect = () =>
                    ({ top: 100 }) as DOMRect;
                cell.getBoundingClientRect = () => ({ top: 700 }) as DOMRect;
                manuscript.scrollTop = 40;

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c8",
                    0,
                    3,
                );
                vi.advanceTimersByTime(100);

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
                    "[aria-label='Manuscript'] > ul",
                )!;
                manuscript.scrollTop = 40;

                ComponentZoomController.ComponentZoomController.zoomOnText(
                    "c9",
                    0,
                    3,
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect(manuscript.scrollTop).toBe(40);
            },
        );
    });

    Vitest.describe("zoomOnCell", () => {
        Vitest.it(
            "scrolls the scrollable of the render tree that has the cell by the distance from it to the cell, and leaves the other tree alone",
            () => {
                const manuscriptScrolledBy: number[] = [];
                const metadataScrolledBy: number[] = [];
                const manuscriptCells: ComponentZoomController.LocateableComponent =
                    {
                        locationOfRenderedComponent: () => 500,
                    };
                const manuscriptScrollable: ComponentZoomController.Scrollable =
                    {
                        locationOnScreen: () => 100,
                        scrollBy: (distance) => {
                            manuscriptScrolledBy.push(distance);
                        },
                    };
                const metadataCells: ComponentZoomController.LocateableComponent =
                    {
                        locationOfRenderedComponent: () => null,
                    };
                const metadataScrollable: ComponentZoomController.Scrollable = {
                    locationOnScreen: () => 40,
                    scrollBy: (distance) => {
                        metadataScrolledBy.push(distance);
                    },
                };
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "metadata",
                    metadataCells,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "metadata",
                    metadataScrollable,
                );
                ComponentZoomController.ComponentZoomController.registerLocateableCells(
                    "manuscript",
                    manuscriptCells,
                );
                ComponentZoomController.ComponentZoomController.registerScrollable(
                    "manuscript",
                    manuscriptScrollable,
                );

                ComponentZoomController.ComponentZoomController.zoomOnCell(
                    "c1",
                );
                vi.advanceTimersByTime(5000);

                Vitest.expect([
                    manuscriptScrolledBy,
                    metadataScrolledBy,
                ]).toEqual([[400], []]);
            },
        );

        Vitest.it("waits until the cell is rendered", () => {
            const scrolledBy: number[] = [];
            const cellLocations: number[] = [];
            const cells: ComponentZoomController.LocateableComponent = {
                locationOfRenderedComponent: () => cellLocations[0] ?? null,
            };
            const scrollable: ComponentZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            ComponentZoomController.ComponentZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            ComponentZoomController.ComponentZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            ComponentZoomController.ComponentZoomController.zoomOnCell("c1");
            vi.advanceTimersByTime(500);
            cellLocations.push(500);
            vi.advanceTimersByTime(500);

            Vitest.expect(scrolledBy).toEqual([400]);
        });

        Vitest.it("scrolls nothing for a cell that no render tree has", () => {
            const scrolledBy: number[] = [];
            const cells: ComponentZoomController.LocateableComponent = {
                locationOfRenderedComponent: () => null,
            };
            const scrollable: ComponentZoomController.Scrollable = {
                locationOnScreen: () => 100,
                scrollBy: (distance) => {
                    scrolledBy.push(distance);
                },
            };
            ComponentZoomController.ComponentZoomController.registerLocateableCells(
                "manuscript",
                cells,
            );
            ComponentZoomController.ComponentZoomController.registerScrollable(
                "manuscript",
                scrollable,
            );

            ComponentZoomController.ComponentZoomController.zoomOnCell("c1");
            vi.advanceTimersByTime(5000);

            Vitest.expect(scrolledBy).toEqual([]);
        });

        Vitest.it(
            "scrolls the pane of the canvas to a cell rendered there, and leaves the other pane alone",
            async () => {
                await CanvasTestHarness.mountCanvas({
                    cells: [
                        CanvasTestHarness.markdownCell("one", "c5"),
                        CanvasTestHarness.markdownCell("two", "c6"),
                        new PlotCell.PlotCell("Bell", [], [], "", false, "p5"),
                    ],
                });
                const manuscript = document.querySelector(
                    "[aria-label='Manuscript'] > ul",
                )!;
                const metadata = document.querySelector(
                    "[aria-label='Metadata'] .tab-pane > ul",
                )!;
                const cell = document.querySelector('li[data-cell-id="c6"]')!;
                manuscript.getBoundingClientRect = () =>
                    ({ top: 100 }) as DOMRect;
                cell.getBoundingClientRect = () => ({ top: 700 }) as DOMRect;
                manuscript.scrollTop = 40;

                ComponentZoomController.ComponentZoomController.zoomOnCell(
                    "c6",
                );
                vi.advanceTimersByTime(100);

                Vitest.expect([
                    manuscript.scrollTop,
                    metadata.scrollTop,
                ]).toEqual([640, 0]);
            },
        );
    });
});
