import { describe, expect, it, vi } from "vitest";
import { CellZoomController } from "../../../../extension/webview/controllers/cell_zoom_controller";
import { CharacterCell } from "authordoc/cells/character_cell";
import { PlaceCell } from "authordoc/cells/place_cell";
import { PlotCell, PlotNode } from "authordoc/cells/plot_cell";
import { SalientConceptCell } from "authordoc/cells/salient_concept_cell";
import { StoryWordRange } from "authordoc/cells/story_word_range";
import {
    markdownCell,
    selectionShown,
    cellType,
    mountCanvas,
    click,
    posted,
    type CellDrawings,
} from "./canvas_test_harness";

describe("the metadata and the manuscript panes", () => {
    const DRAWN_BY_THEIR_IDS: CellDrawings = {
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

    it("labels the metadata pane on the left, with the graph beside it, and the manuscript pane on the right", async () => {
        await mountCanvas({ cellDrawings: DRAWN_BY_THEIR_IDS });

        const metadataTabs = [
            ...document.querySelectorAll(
                ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
            ),
        ].map((tab) => [tab.textContent, tab.getAttribute("aria-selected")]);
        const manuscriptTitle = document.querySelector(
            ".author-file-editor-manuscript-pane .author-file-editor-pane-title",
        )?.textContent;

        expect([metadataTabs, manuscriptTitle]).toEqual([
            [
                ["Metadata", "true"],
                ["Graph", "false"],
            ],
            "Manuscript",
        ]);
    });

    it("highlights the plot of an event clicked in the graph, and zooms on its words in the manuscript", async () => {
        await mountCanvas({
            cells: [
                markdownCell("Once upon a time", "m1"),
                new PlotCell(
                    "Bell",
                    [
                        new PlotNode(
                            "e1",
                            new StoryWordRange(0, 2),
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
        await click(graphTab);

        const zoomOnCellText = vi
            .spyOn(CellZoomController, "zoomOnCellText")
            .mockImplementation(() => undefined);

        await click(
            document.querySelector(".author-file-editor-story-graph-event")!,
        );
        const zoomed = [...zoomOnCellText.mock.calls];
        zoomOnCellText.mockRestore();

        expect([selectionShown(), posted, zoomed]).toEqual([
            {
                storyAnnotationsSelected: {
                    plot: { annotationCellId: "p1", passageId: "e1" },
                },
                storyTextSelected: null,
            },
            [],
            [["m1", 0, 11]],
        ]);
    });

    it.each([
        ["Metadata", ["p1", "k1"], false],
        ["Graph", [], true],
    ])(
        "shows in the metadata pane, once %s is chosen, its cells or the graph",
        async (chosen, cellsShown, graphShown) => {
            await mountCanvas({
                cells: [
                    markdownCell("Once", "m1"),
                    new PlotCell("Bell", [], [], "", false, null, "p1"),
                    new SalientConceptCell("Door", [], "", false, null, "k1"),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });
            const tab = [
                ...document.querySelectorAll(
                    ".author-file-editor-metadata-pane .author-file-editor-pane-tab",
                ),
            ].find((drawn) => drawn.textContent === chosen)!;

            await click(tab);

            const graph = document.querySelector(
                ".author-file-editor-metadata-pane .author-file-editor-story-graph",
            );
            expect([
                cellsDrawnIn(".author-file-editor-metadata-pane"),
                graph !== null,
            ]).toEqual([cellsShown, graphShown]);
        },
    );

    it.each([
        [".author-file-editor-metadata-pane", ["p1", "k1", "v1", "h1"]],
        [".author-file-editor-manuscript-pane", ["m1", "m2"]],
    ])("draws in %s the cells it holds", async (pane, expected) => {
        await mountCanvas({
            cells: [
                markdownCell("Once", "m1"),
                new PlotCell("Bell", [], [], "", false, null, "p1"),
                markdownCell("Twice", "m2"),
                new SalientConceptCell("Door", [], "", false, null, "k1"),
                new CharacterCell("Varn", "", false, null, "v1"),
                new PlaceCell("The hall", "", false, null, "h1"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });

        expect(cellsDrawnIn(pane)).toEqual(expected);
    });

    it.each([
        [
            ".author-file-editor-metadata-pane",
            ["plot", "salient-concept", "character", "place"],
        ],
        [".author-file-editor-manuscript-pane", ["markdown", "chapter"]],
    ])("offers in %s the kinds it holds", async (pane, expected) => {
        await mountCanvas({
            cellTypes: [
                cellType("markdown", "primary"),
                cellType("plot", "primary"),
                cellType("chapter", "primary"),
                cellType("salient-concept", "primary"),
                cellType("character", "primary"),
                cellType("place", "primary"),
            ],
            cellDrawings: DRAWN_BY_THEIR_IDS,
        });

        const offered = [
            ...document.querySelectorAll(
                `${pane} .author-file-editor-insert-cell-menu button`,
            ),
        ].map((button) => button.textContent);

        expect(offered).toEqual(expected);
    });

    it.each([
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
        await mountCanvas({
            cells: [new PlotCell("Bell", [], [], "", false, null, "p1")],
            cellTypes: [
                cellType("plot", "primary"),
                cellType("salient-concept", "primary"),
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

        expect(highlighted).toEqual(expected);
    });

    it("zooms on the first cell of the kind the story generation asks the author to review", async () => {
        const zoomOnCellText = vi
            .spyOn(CellZoomController, "zoomOnCellText")
            .mockImplementation(() => undefined);
        await mountCanvas({
            cells: [
                new PlotCell("Bell", [], [], "", false, null, "p1"),
                new SalientConceptCell("Door", [], "", false, null, "k1"),
                new SalientConceptCell("Key", [], "", false, null, "k2"),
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
        const zoomed = [...zoomOnCellText.mock.calls];
        zoomOnCellText.mockRestore();

        expect(zoomed).toEqual([["k1", 0, 0]]);
    });

    it("points the author at the button that adds the kind the story generation asks for, saying what to do", async () => {
        await mountCanvas({
            cellTypes: [cellType("salient-concept", "primary")],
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

        expect(bubbles).toEqual([
            "Add every salient-concept your story needs here, then press Continue",
        ]);
    });

    it("draws no menu in a pane that holds none of the kinds offered", async () => {
        await mountCanvas({ cellDrawings: DRAWN_BY_THEIR_IDS });

        const menus = document.querySelectorAll(
            ".author-file-editor-metadata-pane .author-file-editor-insert-cell-menu",
        );

        expect(menus.length).toBe(0);
    });

    it.each([
        [".author-file-editor-metadata-pane", ["p1", "k1", null]],
        [".author-file-editor-manuscript-pane", ["m1", "m2", "p1"]],
    ])(
        "inserts in %s before what follows each menu",
        async (pane, expected) => {
            await mountCanvas({
                cells: [
                    markdownCell("Once", "m1"),
                    markdownCell("Twice", "m2"),
                    new PlotCell("Bell", [], [], "", false, null, "p1"),
                    new SalientConceptCell("Door", [], "", false, null, "k1"),
                ],
                cellTypes: [
                    cellType("markdown", "primary"),
                    cellType("plot", "primary"),
                ],
                cellDrawings: DRAWN_BY_THEIR_IDS,
            });

            for (const menu of document.querySelectorAll(
                `${pane} .author-file-editor-insert-cell-menu`,
            )) {
                await click(menu.querySelector("button")!);
            }

            expect(
                posted.map(
                    (invocation) => invocation.commandArguments.beforeCellId,
                ),
            ).toEqual(expected);
        },
    );
});
