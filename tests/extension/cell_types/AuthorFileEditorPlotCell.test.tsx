import * as Vitest from "vitest";
import { vi } from "vitest";
import * as AuthorFileEditorPlotCell from "../../../extension/webview/cell_types/AuthorFileEditorPlotCell";
import * as AuthorFileEditorSelectionFence from "../../../extension/webview/author_editor_old/AuthorFileEditorSelectionFence";
import * as ComponentZoomController from "../../../extension/webview/view_controllers/component_zoom_controller";
import * as React from "react";
import * as monaco from "monaco-editor/editor/editor.api";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import type * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const THE_STORY = `<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`;

const THE_DOOR = `<!-- cell: plot id="p1" title="The door" -->

She finds the door.
`;

const THE_DOOR_ON_BOTH_PASSAGES = `<!-- cell: plot id="p1" title="The door" nodes="n1:c2:8-17, n2:c3:9-18" -->

She finds the door.
`;

const THE_DOOR_LEADING_TO_THE_BELL = `<!-- cell: plot id="p1" title="The door" nodes="n1:c2:8-17, n2:c3:9-18" edges="e1:n1>n2" -->

She finds the door.
`;

const THE_DOOR_ON_ITS_PASSAGE = `<!-- cell: plot id="p1" title="The door" nodes="n1:c2:8-17" -->

She finds the door.
`;

const THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT = `<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: character id="d1" title="Lia" -->

<!-- cell: plot id="p1" title="The door" edges="x1:e1>e2" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" characters="v1" words="c2:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`;

const MOTHERHOOD = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.
`;

const THE_PROMISE = `<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.
`;

const THE_DOOR_REFERENCING_MOTHERHOOD = `<!-- cell: plot id="p1" title="The door" concepts="k1" -->

She finds the door.
`;

const THE_DOOR_REFERENCING_BOTH_CONCEPTS = `<!-- cell: plot id="p1" title="The door" concepts="k1, k2" -->

She finds the door.
`;

Vitest.describe("a plot cell", () => {
    let posted: unknown[] = [];
    let selected: unknown[] = [];
    let root: ReactDomClient.Root;

    Vitest.afterEach(() => vi.restoreAllMocks());

    interface WhatTheCellIsGiven {
        story: string;
        isShownInTheManuscript?: boolean;
        eventIdSelected?: string | null;
        storyTextSelected?: StoryWordsIterator.StoryTextSpan | null;
    }

    async function mountPlots(options: WhatTheCellIsGiven): Promise<void> {
        posted = [];
        selected = [];
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        root = ReactDomClient.createRoot(container);
        const story = Storydoc.Document.deserialize(options.story);
        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionContext.Provider
                    value={{
                        storyAnnotationsSelected: {
                            plot: {
                                annotationCellId: options.isShownInTheManuscript
                                    ? "p1"
                                    : null,
                                passageId: options.eventIdSelected ?? null,
                            },
                        },
                        storyTextSelected: options.storyTextSelected ?? null,
                        selectTheStoryAnnotation: (
                            cellKind,
                            annotationCellId,
                        ) => selected.push({ cellKind, annotationCellId }),
                        selectThePassage: (cellKind, passageId) =>
                            selected.push({ cellKind, passageId }),
                        selectTheStoryText: (storyTextSelected) =>
                            selected.push(storyTextSelected),
                    }}
                >
                    <AuthorFileEditorPlotCell.AuthorFileEditorPlotCell
                        cell={story.cellWithId("p1") as PlotCell.PlotCell}
                        story={story}
                        sendMessagesToVscode={(message) => posted.push(message)}
                    />
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionContext.Provider>,
            );
        });
    }

    async function click(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });
    }

    async function press(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(
                new MouseEvent("mousedown", { bubbles: true }),
            );
        });
    }

    async function letGo(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
        });
    }

    async function startDragging(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(
                new MouseEvent("dragstart", { bubbles: true }),
            );
        });
    }

    async function dragOver(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(
                new MouseEvent("dragenter", { bubbles: true }),
            );
        });
    }

    async function dropOn(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("drop", { bubbles: true }));
        });
    }

    Vitest.it("shows the plot's title, overview and trajectory", async () => {
        await mountPlots({
            story: [THE_STORY, THE_DOOR_ON_ITS_PASSAGE].join("\n"),
            isShownInTheManuscript: true,
            eventIdSelected: null,
        });

        const titleShown =
            document.querySelector<HTMLInputElement>(".form-control")!.value;
        const descriptionShown = document.querySelector(
            ".markdown-rendered p",
        )?.textContent;
        const nodeShown = document.querySelector(
            ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
        )?.textContent;
        Vitest.expect(titleShown).toBe("The door");
        Vitest.expect(descriptionShown).toBe("She finds the door.");
        Vitest.expect(nodeShown).toBe("the door.");
    });

    Vitest.it("overview rendered as markdown", async () => {
        await mountPlots({
            story: [THE_STORY, THE_DOOR].join("\n"),
        });

        Vitest.expect(document.getElementById("p1")!.innerHTML).toBe(
            "<p>She finds the door.</p>\n",
        );
    });

    Vitest.it(
        "asks for the plot's title to be replaced as the author types it",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const titleBox =
                document.querySelector<HTMLInputElement>(".form-control")!;
            const setTheValue = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!.set!;

            await React.act(async () => {
                setTheValue.call(titleBox, "The doors");
                titleBox.dispatchEvent(new Event("input", { bubbles: true }));
            });

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "replaceCell",
                    commandArguments: {
                        cell: '<!-- cell: plot id="p1" title="The doors" -->\n\n<ol title="She finds the door.">\n</ol>\n',
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "asks only for the event whose node is clicked to be selected",
        async () => {
            await mountPlots({
                story: [
                    THE_STORY,
                    THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                ].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const nodeOfTheEventUntold = document.querySelectorAll(
                ".author-file-editor-plot-trajectory-node",
            )[1];

            await click(nodeOfTheEventUntold);

            Vitest.expect([selected, posted]).toEqual([
                [{ cellKind: "plot", passageId: "e2" }],
                [],
            ]);
        },
    );

    Vitest.it(
        "keeps the concepts the plot references when it is retitled",
        async () => {
            await mountPlots({
                story: [
                    THE_STORY,
                    MOTHERHOOD,
                    THE_DOOR_REFERENCING_MOTHERHOOD,
                ].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const titleBox =
                document.querySelector<HTMLInputElement>(".form-control")!;
            const setTheValue = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!.set!;

            await React.act(async () => {
                setTheValue.call(titleBox, "The doors");
                titleBox.dispatchEvent(new Event("input", { bubbles: true }));
            });

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "replaceCell",
                    commandArguments: {
                        cell: '<!-- cell: plot id="p1" title="The doors" concepts="k1" -->\n\n<ol title="She finds the door.">\n</ol>\n',
                    },
                },
            ]);
        },
    );

    Vitest.describe("the plot's concepts", () => {
        Vitest.it(
            "lists the concepts the plot references by their titles",
            async () => {
                await mountPlots({
                    story: [
                        THE_STORY,
                        MOTHERHOOD,
                        THE_PROMISE,
                        THE_DOOR_REFERENCING_MOTHERHOOD,
                    ].join("\n"),
                    isShownInTheManuscript: true,
                    eventIdSelected: null,
                });

                const conceptsShown = Array.from(
                    document.querySelectorAll(
                        ".author-file-editor-plot-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown",
                    ),
                    (concept) => concept.textContent,
                );
                Vitest.expect(conceptsShown).toEqual(["Motherhood"]);
            },
        );

        Vitest.it("asks for a concept to stop being referenced", async () => {
            await mountPlots({
                story: [
                    THE_STORY,
                    MOTHERHOOD,
                    THE_PROMISE,
                    THE_DOOR_REFERENCING_MOTHERHOOD,
                ].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const removeButton = document.querySelector(
                ".author-file-editor-plot-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-removed",
            )!;

            await click(removeButton);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "removeConceptFromPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        conceptCellId: "k1",
                    },
                },
            ]);
        });

        Vitest.it(
            "offers only the concepts the plot does not reference yet",
            async () => {
                await mountPlots({
                    story: [
                        THE_STORY,
                        MOTHERHOOD,
                        THE_PROMISE,
                        THE_DOOR_REFERENCING_MOTHERHOOD,
                    ].join("\n"),
                    isShownInTheManuscript: true,
                    eventIdSelected: null,
                });
                const chooseButton = document.querySelector(
                    ".author-file-editor-plot-concepts .author-file-editor-cell-reference-chosen",
                )!;

                await click(chooseButton);

                const conceptsOffered = Array.from(
                    document.querySelectorAll(
                        ".author-file-editor-plot-concepts .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown",
                    ),
                    (concept) => concept.textContent,
                );
                Vitest.expect(conceptsOffered).toEqual(["The promise"]);
            },
        );

        Vitest.it(
            "asks for the concept chosen to be referenced, and stops offering",
            async () => {
                await mountPlots({
                    story: [
                        THE_STORY,
                        MOTHERHOOD,
                        THE_PROMISE,
                        THE_DOOR_REFERENCING_MOTHERHOOD,
                    ].join("\n"),
                    isShownInTheManuscript: true,
                    eventIdSelected: null,
                });
                const chooseButton = document.querySelector(
                    ".author-file-editor-plot-concepts .author-file-editor-cell-reference-chosen",
                )!;
                await click(chooseButton);
                const thePromise = document.querySelector(
                    ".author-file-editor-plot-concepts .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown",
                )!;

                await click(thePromise);

                const offering = document.querySelector(
                    ".author-file-editor-plot-concepts .author-file-editor-cell-references-to-choose",
                );
                Vitest.expect(posted).toEqual([
                    {
                        type: "invoke",
                        commandName: "addConceptToPlot",
                        commandArguments: {
                            annotationCellId: "p1",
                            conceptCellId: "k2",
                        },
                    },
                ]);
                Vitest.expect(offering).toBeNull();
            },
        );

        Vitest.it(
            "offers nothing to reference once the plot references every concept",
            async () => {
                await mountPlots({
                    story: [
                        THE_STORY,
                        MOTHERHOOD,
                        THE_PROMISE,
                        THE_DOOR_REFERENCING_BOTH_CONCEPTS,
                    ].join("\n"),
                    isShownInTheManuscript: true,
                    eventIdSelected: null,
                });

                const chooseButton = document.querySelector<HTMLButtonElement>(
                    ".author-file-editor-plot-concepts .author-file-editor-cell-reference-chosen",
                )!;
                Vitest.expect(chooseButton.disabled).toBe(true);
            },
        );
    });

    Vitest.it("lists the trajectory in the order it is written", async () => {
        await mountPlots({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
            eventIdSelected: null,
        });

        const nodesShown = [
            ...document.querySelectorAll(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
            ),
        ].map((node) => node.textContent);
        Vitest.expect(nodesShown).toEqual(["the door.", "the bell."]);
    });

    Vitest.it("keeps two nodes holding the same words apart", async () => {
        const reactSaid = vi.spyOn(console, "error");

        await mountPlots({
            story: [
                THE_STORY,
                '<!-- cell: plot id="p1" title="The door" nodes="n1:c2:8-17, n2:c2:8-17" -->\n\nShe finds the door.\n',
            ].join("\n"),
            isShownInTheManuscript: true,
            eventIdSelected: null,
        });

        Vitest.expect(reactSaid).not.toHaveBeenCalled();
    });

    Vitest.it(
        "selects the second node of the trajectory, and zooms on its words in the manuscript",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const wordsOfTheSecondNode = document.querySelectorAll(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
            )[1];

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await click(wordsOfTheSecondNode);
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

            Vitest.expect([selected, posted, zoomed]).toEqual([
                [{ cellKind: "plot", passageId: "n2" }],
                [],
                [["c3", 9, 18]],
            ]);
        },
    );

    Vitest.it("marks the node selected", async () => {
        await mountPlots({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
            eventIdSelected: "n1",
        });

        const nodesMarked = [
            ...document.querySelectorAll(".author-file-editor-plot-event"),
        ].map((event) =>
            event.classList.contains("author-file-editor-plot-event-selected"),
        );
        Vitest.expect(nodesMarked).toEqual([true, false]);
    });

    Vitest.it.each([
        {
            trajectory: "once a node above it is taken out",
            nodes: "n2:c3:9-18",
            nodesMarked: [true],
        },
        {
            trajectory: "once the node selected is taken out",
            nodes: "n1:c2:8-17",
            nodesMarked: [false],
        },
    ])(
        "marks the node selected, and only that node, $trajectory",
        async ({ nodes, nodesMarked }) => {
            await mountPlots({
                story: [
                    THE_STORY,
                    `<!-- cell: plot id="p1" title="The door" nodes="${nodes}" -->\n\nShe finds the door.\n`,
                ].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: "n2",
            });

            const nodesShownMarked = [
                ...document.querySelectorAll(".author-file-editor-plot-event"),
            ].map((event) =>
                event.classList.contains(
                    "author-file-editor-plot-event-selected",
                ),
            );
            Vitest.expect(nodesShownMarked).toEqual(nodesMarked);
        },
    );

    Vitest.it("asks for a node to be taken out of the trajectory", async () => {
        await mountPlots({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
            eventIdSelected: null,
        });
        const secondRemoveButton = document.querySelectorAll(
            "[aria-label='Take this event out of the trajectory']",
        )[1];

        await click(secondRemoveButton);

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "removeNodeFromPlot",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "n2",
                },
            },
        ]);
    });

    Vitest.it(
        "asks for an untold event to be added, and selected, when no words are selected",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
                "3f1c0e2a-0000-4000-8000-000000000001",
            );
            const addButton = document.querySelector(
                ".author-file-editor-story-annotation-assign",
            )!;

            await click(addButton);

            Vitest.expect([selected, posted]).toEqual([
                [
                    {
                        cellKind: "plot",
                        passageId: "3f1c0e2a-0000-4000-8000-000000000001",
                    },
                ],
                [
                    {
                        type: "invoke",
                        commandName: "addEventToPlot",
                        commandArguments: {
                            annotationCellId: "p1",
                            nodeId: "3f1c0e2a-0000-4000-8000-000000000001",
                        },
                    },
                ],
            ]);
        },
    );

    Vitest.it(
        "asks for the selected words to be added to the selected plot",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
                storyTextSelected: {
                    cellId: "m1",
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 8,
                },
            });
            const assignButton = document.querySelector(
                ".author-file-editor-story-annotation-assign",
            )!;

            await click(assignButton);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "assignStoryTextToPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        cellId: "m1",
                        startCharacterOffsetInCell: 4,
                        endCharacterOffsetInCell: 8,
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "asks for the node dragged from to be connected to the node let go on",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const nodes = document.querySelectorAll(
                ".author-file-editor-plot-trajectory-node",
            );

            await press(nodes[1]);
            await letGo(nodes[0]);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "addEdgeToPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        fromNodeId: "n2",
                        toNodeId: "n1",
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "asks for the node dragged to take the place of the node dropped on",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const grips = document.querySelectorAll(
                ".author-file-editor-plot-event [aria-label='Drag to move']",
            );
            const rows = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await startDragging(grips[1]);
            await dragOver(rows[0]);
            await dropOn(rows[0]);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "moveNodeInPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        nodeId: "n2",
                        inPlaceOfNodeId: "n1",
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "redraws the lines for where the node lands while dragging",
        async () => {
            vi.spyOn(
                HTMLElement.prototype,
                "offsetHeight",
                "get",
            ).mockReturnValue(100);
            await mountPlots({
                story: [THE_STORY, THE_DOOR_LEADING_TO_THE_BELL].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const grips = document.querySelectorAll(
                ".author-file-editor-plot-event [aria-label='Drag to move']",
            );
            const rows = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await startDragging(grips[0]);
            await dragOver(rows[1]);

            const arrowheadDrawn = document
                .querySelector(
                    ".author-file-editor-plot-trajectory-edge-arrowhead",
                )
                ?.getAttribute("d");
            Vitest.expect(arrowheadDrawn).toBe(
                "M 3.5 102.5 L 10.5 102.5 L 7 97.5 Z",
            );
        },
    );

    Vitest.it(
        "asks for the nodes whose line is clicked to be disconnected",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_LEADING_TO_THE_BELL].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const edge = document.querySelector(
                ".author-file-editor-plot-trajectory-edge",
            )!;

            await click(edge);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "removeEdgeFromPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        edgeId: "e1",
                    },
                },
            ]);
        },
    );

    Vitest.it.each([
        ["highlighted, while they are not", false, "p1"],
        ["no longer highlighted, while they are", true, null],
    ])(
        "asks for its words in the manuscript to be %s",
        async (_, isShownInTheManuscript, annotationCellId) => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript,
            });
            const shownInTheManuscript = document.querySelector(
                "[aria-label='Cell actions'] [aria-pressed]",
            )!;

            await click(shownInTheManuscript);

            Vitest.expect([selected, posted]).toEqual([
                [{ cellKind: "plot", annotationCellId }],
                [],
            ]);
        },
    );

    Vitest.it(
        "draws the button that highlights its words in the cell's menu",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: false,
            });

            const inTheMenu = document.querySelectorAll(
                "[aria-label='Cell actions'] [aria-label='Highlight its words in the manuscript']",
            ).length;
            Vitest.expect(inTheMenu).toBe(1);
        },
    );

    Vitest.it(
        "asks for its words to be highlighted before an event of it is selected, while they are not",
        async () => {
            await mountPlots({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: false,
            });
            const wordsOfTheSecondNode = document.querySelectorAll(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
            )[1];

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await click(wordsOfTheSecondNode);
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

            Vitest.expect([selected, posted, zoomed]).toEqual([
                [
                    { cellKind: "plot", annotationCellId: "p1" },
                    { cellKind: "plot", passageId: "n2" },
                ],
                [],
                [["c3", 9, 18]],
            ]);
        },
    );

    Vitest.describe("the plot's main characters", () => {
        const FOLLOWING_VARN = [
            THE_STORY,
            '<!-- cell: character id="v1" title="Varn" -->',
            "",
            '<!-- cell: character id="d1" title="Lia" -->',
            "",
            '<!-- cell: plot id="p1" title="The door" characters="v1" -->',
            "",
            "She finds the door.",
            "",
        ].join("\n");

        Vitest.it(
            "lists the characters the plot follows by their names",
            async () => {
                await mountPlots({ story: FOLLOWING_VARN });

                const followed = [
                    ...document.querySelectorAll(
                        ".author-file-editor-plot-characters .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown",
                    ),
                ].map((character) => character.textContent);
                Vitest.expect(followed).toEqual(["Varn"]);
            },
        );

        Vitest.it(
            "offers only the characters the plot does not follow yet",
            async () => {
                await mountPlots({ story: FOLLOWING_VARN });
                const chooseButton = document.querySelector(
                    ".author-file-editor-plot-characters .author-file-editor-cell-reference-chosen",
                )!;

                await click(chooseButton);

                const offered = [
                    ...document.querySelectorAll(
                        ".author-file-editor-plot-characters .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown",
                    ),
                ].map((character) => character.textContent);
                Vitest.expect(offered).toEqual(["Lia"]);
            },
        );

        Vitest.it("asks for the character chosen to be followed", async () => {
            await mountPlots({ story: FOLLOWING_VARN });
            await click(
                document.querySelector(
                    ".author-file-editor-plot-characters .author-file-editor-cell-reference-chosen",
                )!,
            );

            await click(
                document.querySelector(
                    ".author-file-editor-plot-characters .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown",
                )!,
            );

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "addCharacterToPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        characterCellId: "d1",
                    },
                },
            ]);
        });

        Vitest.it("asks for a character to stop being followed", async () => {
            await mountPlots({ story: FOLLOWING_VARN });

            await click(
                document.querySelector(
                    ".author-file-editor-plot-characters .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-removed",
                )!,
            );

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "removeCharacterFromPlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        characterCellId: "v1",
                    },
                },
            ]);
        });
    });

    Vitest.it(
        "asks for the plot's overview, and only that, to be changed as the author types it",
        async () => {
            await mountPlots({
                story: [
                    THE_STORY,
                    THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                ].join("\n"),
                isShownInTheManuscript: true,
                eventIdSelected: null,
            });
            const descriptionRendered =
                document.querySelector(".markdown-rendered")!;

            await React.act(async () => {
                descriptionRendered.dispatchEvent(
                    new MouseEvent("dblclick", { bubbles: true }),
                );
            });
            const openEditors = monaco.editor.getEditors();
            const overviewEditor = openEditors[0];
            const endOfTheOverview = overviewEditor
                .getModel()!
                .getPositionAt(19);
            await React.act(async () => {
                overviewEditor.setPosition(endOfTheOverview);
                overviewEditor.trigger("keyboard", "type", { text: "!" });
            });

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "redescribePlot",
                    commandArguments: {
                        annotationCellId: "p1",
                        overview: "She finds the door.!",
                    },
                },
            ]);
        },
    );
});
