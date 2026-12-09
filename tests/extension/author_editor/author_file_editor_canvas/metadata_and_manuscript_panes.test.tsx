import * as Vitest from "vitest";
import { vi } from "vitest";
import * as ComponentZoomController from "../../../../extension/webview/view_controllers/component_zoom_controller";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as Storydoc from "authordoc/storydoc";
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

    const A_STORY_WITH_AN_EVENT_SHARED_BY_PLOTS = `<!-- cell: character id="v1" title="Varn" -->

<!-- cell: character id="d1" title="Lia" -->

<!-- cell: place id="h1" title="The house" -->

<!-- cell: place id="h2" title="The court" -->

<!-- cell: plot id="p1" title="Love" edges="x1:e1>e2" -->

<ol>
<li id="e1" timestamp="1" place="h1" characters="v1">Varn asks Lia to walk.</li>
<li id="e2" timestamp="2" place="h2" characters="v1, d1">Lia stands before the court.</li>
</ol>

<!-- cell: plot id="p2" title="Injustice" -->

<ol>
<li id="f1" timestamp="2" place="h2" characters="d1">Lia pleads for the weavers.</li>
</ol>
`;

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
                    "[aria-label='Metadata'] .nav-link",
                ),
            ].map((tab) => [
                tab.textContent,
                tab.getAttribute("aria-selected"),
            ]);
            const manuscriptTitle = document.querySelector(
                "[aria-label='Manuscript'] > .card-header",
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
                                new StoryWordRange.StoryWordRange("m1", 0, 11),
                                "1",
                                "",
                                [],
                                "The bell rings.",
                            ),
                        ],
                        [],
                        "",
                        false,
                        "p1",
                    ),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const graphTab = [
                ...document.querySelectorAll(
                    "[aria-label='Metadata'] .nav-link",
                ),
            ].find((tab) => tab.textContent === "Graph")!;
            await CanvasTestHarness.click(graphTab);

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await CanvasTestHarness.click(
                document.querySelector(
                    ".author-file-editor-story-graph-event",
                )!,
            );
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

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
        [
            "the plot whose rail the event is on",
            "Plots",
            2,
            { annotationCellId: "p2", passageId: "f1" },
        ],
        [
            "the first plot that has the event, off the rails of the plots",
            "Characters",
            2,
            { annotationCellId: "p1", passageId: "e2" },
        ],
    ])(
        "selects, once an event shared by plots is clicked in the graph, %s",
        async (_, view, boxClicked, expected) => {
            const story = Storydoc.Document.deserialize(
                A_STORY_WITH_AN_EVENT_SHARED_BY_PLOTS,
            );
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("Once upon a time", "m1"),
                    ...story.cells,
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const graphTab = [
                ...document.querySelectorAll(
                    "[aria-label='Metadata'] .nav-link",
                ),
            ].find((tab) => tab.textContent === "Graph")!;
            await CanvasTestHarness.click(graphTab);
            const viewTab = [
                ...document.querySelectorAll(
                    "[aria-label='Metadata'] .nav-pills .nav-link",
                ),
            ].find((tab) => tab.textContent === view)!;
            await CanvasTestHarness.click(viewTab);
            const box = document.querySelectorAll(
                ".author-file-editor-story-graph-event",
            )[boxClicked];

            await CanvasTestHarness.click(box);

            Vitest.expect(CanvasTestHarness.selectionShown()).toEqual({
                storyAnnotationsSelected: { plot: expected },
                storyTextSelected: null,
            });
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
                    new PlotCell.PlotCell("Bell", [], [], "", false, "p1"),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
                        "k1",
                    ),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const tab = [
                ...document.querySelectorAll(
                    "[aria-label='Metadata'] .nav-link",
                ),
            ].find((drawn) => drawn.textContent === chosen)!;

            await CanvasTestHarness.click(tab);

            const graph = document.querySelector(
                "[aria-label='Metadata'] .author-file-editor-story-graph",
            );
            Vitest.expect([
                cellsDrawnIn("[aria-label='Metadata']"),
                graph !== null,
            ]).toEqual([cellsShown, graphShown]);
        },
    );

    Vitest.it.each([
        ["[aria-label='Metadata']", ["p1", "k1", "v1", "h1"]],
        ["[aria-label='Manuscript']", ["m1", "m2"]],
    ])("draws in %s the cells it holds", async (pane, expected) => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("Once", "m1"),
                new PlotCell.PlotCell("Bell", [], [], "", false, "p1"),
                CanvasTestHarness.markdownCell("Twice", "m2"),
                new SalientConceptCell.SalientConceptCell(
                    "Door",
                    [],
                    "",
                    false,
                    "k1",
                ),
                new CharacterCell.CharacterCell("Varn", "", false, "v1"),
                new PlaceCell.PlaceCell("The hall", "", false, "h1"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });

        Vitest.expect(cellsDrawnIn(pane)).toEqual(expected);
    });

    Vitest.it.each([
        [
            "[aria-label='Metadata']",
            ["plot", "salient-concept", "character", "place"],
        ],
        ["[aria-label='Manuscript']", ["markdown", "chapter"]],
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
            cells: [new PlotCell.PlotCell("Bell", [], [], "", false, "p1")],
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
                "[aria-label='Metadata'] .author-file-editor-insert-cell-menu",
            ),
        ].map((menu) =>
            [...menu.querySelectorAll(".btn-primary")].map(
                (button) => button.textContent,
            ),
        );

        Vitest.expect(highlighted).toEqual(expected);
    });

    Vitest.it(
        "zooms on the first cell of the kind the story generation asks the author to review",
        async () => {
            const zoomOnCell = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnCell",
                )
                .mockImplementation(() => undefined);
            await CanvasTestHarness.mountCanvas({
                cells: [
                    new PlotCell.PlotCell("Bell", [], [], "", false, "p1"),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
                        "k1",
                    ),
                    new SalientConceptCell.SalientConceptCell(
                        "Key",
                        [],
                        "",
                        false,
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

            const bubbles = [...document.querySelectorAll(".tooltip")].map(
                (bubble) => bubble.textContent,
            );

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
                "[aria-label='Metadata'] .author-file-editor-insert-cell-menu",
            );

            Vitest.expect(menus.length).toBe(0);
        },
    );

    Vitest.it.each([
        ["[aria-label='Metadata']", ["p1", "k1", null]],
        ["[aria-label='Manuscript']", ["m1", "m2", "p1"]],
    ])(
        "inserts in %s before what follows each menu",
        async (pane, expected) => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("Once", "m1"),
                    CanvasTestHarness.markdownCell("Twice", "m2"),
                    new PlotCell.PlotCell("Bell", [], [], "", false, "p1"),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [],
                        "",
                        false,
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
