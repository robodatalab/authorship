import * as Vitest from "vitest";
import { vi } from "vitest";
import * as CellZoomController from "../../../../extension/webview/controllers/cell_zoom_controller";
import * as CharacterCell from "authordoc/cells/character_cell";
import * as PlaceCell from "authordoc/cells/place_cell";
import * as PlotCell from "authordoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/cells/story_word_range";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the metadata and the manuscript panes", () => {
    const DRAWN_BY_THEIR_IDS: CanvasTestHarness.CellDrawings = {
        markdown: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        plot: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        "salient-concept": (cell) => (
            <div className="test-cell">{cell.uniqueId}</div>
        ),
        character: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
        place: (cell) => <div className="test-cell">{cell.uniqueId}</div>,
    };

    function cellsDrawnIn(pane: string): (string | null)[] {
        return [...document.querySelectorAll(`${pane} .test-cell`)].map(
            (drawn) => drawn.textContent,
        );
    }

    Vitest.it(
        "labels the metadata pane on the left, with the graph beside it, and the manuscript pane on the right",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });

            const metadataTabs = [
                ...document.querySelectorAll(
                    ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
                ),
            ].map((tab) => [
                tab.textContent,
                tab.getAttribute("aria-selected"),
            ]);
            const manuscriptTitle = document.querySelector(
                ".author-file-editor-manuscript-pane .author-file-editor-pane-title",
            )?.textContent;

            Vitest.expect([metadataTabs, manuscriptTitle]).toEqual([
                [
                    ["Metadata", "true"],
                    ["Graph", "false"],
                ],
                "Manuscript",
            ]);
        },
    );

    Vitest.it(
        "highlights the plot of an event clicked in the graph, and zooms on its words in the manuscript",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("Once upon a time", "m1"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [
                            new PlotCell.PlotNode(
                                "e1",
                                new StoryWordRange.StoryWordRange(0, 2),
                                "1",
                                "",
                                [],
                                "The bell rings.",
                            ),
                        ],
                        [],
                        "",
                        false,
                        null,
                        "p1",
                    ),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const graphTab = [
                ...document.querySelectorAll(
                    ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
                ),
            ].find((tab) => tab.textContent === "Graph")!;
            await CanvasTestHarness.click(graphTab);

            const zoomOnCellText = vi
                .spyOn(CellZoomController.CellZoomController, "zoomOnCellText")
                .mockImplementation(() => undefined);

            await CanvasTestHarness.click(
                document.querySelector(
                    ".author-file-editor-story-graph-event",
                )!,
            );
            const zoomed = [...zoomOnCellText.mock.calls];
            zoomOnCellText.mockRestore();

            Vitest.expect([
                CanvasTestHarness.selectionShown(),
                CanvasTestHarness.posted,
                zoomed,
            ]).toEqual([
                {
                    storyAnnotationsSelected: {
                        plot: { annotationCellId: "p1", passageId: "e1" },
                    },
                    storyTextSelected: null,
                },
                [],
                [["m1", 0, 11]],
            ]);
        },
    );

    Vitest.it.each([
        ["Metadata", ["p1", "k1"], false],
        ["Graph", [], true],
    ])(
        "shows in the metadata pane, once %s is chosen, its cells or the graph",
        async (chosen, cellsShown, graphShown) => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("Once", "m1"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p1",
                    ),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
                        null,
                        "k1",
                    ),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const tab = [
                ...document.querySelectorAll(
                    ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
                ),
            ].find((drawn) => drawn.textContent === chosen)!;

            await CanvasTestHarness.click(tab);

            const graph = document.querySelector(
                ".author-file-editor-metadata-pane .author-file-editor-story-graph",
            );
            Vitest.expect([
                cellsDrawnIn(".author-file-editor-metadata-pane"),
                graph !== null,
            ]).toEqual([cellsShown, graphShown]);
        },
    );

    Vitest.it.each([
        [".author-file-editor-metadata-pane", ["p1", "k1", "v1", "h1"]],
        [".author-file-editor-manuscript-pane", ["m1", "m2"]],
    ])("draws in %s the cells it holds", async (pane, expected) => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("Once", "m1"),
                new PlotCell.PlotCell("Bell", [], [], "", false, null, "p1"),
                CanvasTestHarness.markdownCell("Twice", "m2"),
                new SalientConceptCell.SalientConceptCell(
                    "Door",
                    [],
                    "",
                    false,
                    null,
                    "k1",
                ),
                new CharacterCell.CharacterCell("Varn", "", false, null, "v1"),
                new PlaceCell.PlaceCell("The hall", "", false, null, "h1"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });

        Vitest.expect(cellsDrawnIn(pane)).toEqual(expected);
    });

    Vitest.it.each([
        [
            ".author-file-editor-metadata-pane",
            ["plot", "salient-concept", "character", "place"],
        ],
        [".author-file-editor-manuscript-pane", ["markdown", "chapter"]],
    ])("offers in %s the kinds it holds", async (pane, expected) => {
        await CanvasTestHarness.mountCanvas({
            cellTypes: [
                CanvasTestHarness.cellType("markdown", "primary"),
                CanvasTestHarness.cellType("plot", "primary"),
                CanvasTestHarness.cellType("chapter", "primary"),
                CanvasTestHarness.cellType("salient-concept", "primary"),
                CanvasTestHarness.cellType("character", "primary"),
                CanvasTestHarness.cellType("place", "primary"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });

        const offered = [
            ...document.querySelectorAll(
                `${pane} .author-file-editor-insert-cell-menu button`,
            ),
        ].map((button) => button.textContent);

        Vitest.expect(offered).toEqual(expected);
    });

    Vitest.it.each([
        [
            "the button that adds the kind the story generation asks for, at the top of the metadata pane",
            {
                kind: "command",
                cellKind: "salient-concept",
                commandName: "insertCell",
            },
            [["salient-concept"], []],
        ],
        [
            "no button when the story generation asks for a review",
            { kind: "editor" },
            [[], []],
        ],
    ] as const)("highlights %s", async (_, shown, expected) => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                new PlotCell.PlotCell("Bell", [], [], "", false, null, "p1"),
            ],
            cellTypes: [
                CanvasTestHarness.cellType("plot", "primary"),
                CanvasTestHarness.cellType("salient-concept", "primary"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
            storyGeneration: {
                running: false,
                progress: { steps: [] },
                stages: [{ name: "concept titles", done: false }],
                asked: { stage: "concept titles", shown },
            },
        });

        const highlighted = [
            ...document.querySelectorAll(
                ".author-file-editor-metadata-pane .author-file-editor-insert-cell-menu",
            ),
        ].map((menu) =>
            [
                ...menu.querySelectorAll(
                    ".author-file-editor-insert-cell-menu-button-highlighted",
                ),
            ].map((button) => button.textContent),
        );

        Vitest.expect(highlighted).toEqual(expected);
    });

    Vitest.it(
        "zooms on the first cell of the kind the story generation asks the author to review",
        async () => {
            const zoomOnCell = vi
                .spyOn(CellZoomController.CellZoomController, "zoomOnCell")
                .mockImplementation(() => undefined);
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p1",
                    ),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
                        null,
                        "k1",
                    ),
                    new SalientConceptCell.SalientConceptCell(
                        "Key",
                        [],
                        "",
                        false,
                        null,
                        "k2",
                    ),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
                storyGeneration: {
                    running: false,
                    progress: { steps: [] },
                    stages: [{ name: "concept titles", done: false }],
                    asked: {
                        stage: "concept titles",
                        shown: { kind: "cells", cellKind: "salient-concept" },
                    },
                },
            });
            const zoomed = [...zoomOnCell.mock.calls];
            zoomOnCell.mockRestore();

            Vitest.expect(zoomed).toEqual([["k1"]]);
        },
    );

    Vitest.it(
        "points the author at the button that adds the kind the story generation asks for, saying what to do",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cellTypes: [
                    CanvasTestHarness.cellType("salient-concept", "primary"),
                ],
                storyGeneration: {
                    running: false,
                    progress: { steps: [] },
                    stages: [{ name: "concept titles", done: false }],
                    asked: {
                        stage: "concept titles",
                        shown: {
                            kind: "command",
                            cellKind: "salient-concept",
                            commandName: "insertCell",
                        },
                    },
                },
            });

            const bubbles = [
                ...document.querySelectorAll(
                    ".author-file-editor-insert-cell-menu-bubble",
                ),
            ].map((bubble) => bubble.textContent);

            Vitest.expect(bubbles).toEqual([
                "Add every salient-concept your story needs here, then press Continue",
            ]);
        },
    );

    Vitest.it(
        "draws no menu in a pane that holds none of the kinds offered",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });

            const menus = document.querySelectorAll(
                ".author-file-editor-metadata-pane .author-file-editor-insert-cell-menu",
            );

            Vitest.expect(menus.length).toBe(0);
        },
    );

    Vitest.it.each([
        [".author-file-editor-metadata-pane", ["p1", "k1", null]],
        [".author-file-editor-manuscript-pane", ["m1", "m2", "p1"]],
    ])(
        "inserts in %s before what follows each menu",
        async (pane, expected) => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("Once", "m1"),
                    CanvasTestHarness.markdownCell("Twice", "m2"),
                    new PlotCell.PlotCell(
                        "Bell",
                        [],
                        [],
                        "",
                        false,
                        null,
                        "p1",
                    ),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
                        null,
                        "k1",
                    ),
                ],
                cellTypes: [
                    CanvasTestHarness.cellType("markdown", "primary"),
                    CanvasTestHarness.cellType("plot", "primary"),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });

            for (const menu of document.querySelectorAll(
                `${pane} .author-file-editor-insert-cell-menu`,
            )) {
                await CanvasTestHarness.click(menu.querySelector("button")!);
            }

            Vitest.expect(
                CanvasTestHarness.posted.map(
                    (invocation) => invocation.commandArguments.beforeCellId,
                ),
            ).toEqual(expected);
        },
    );
});
