import * as Vitest from "vitest";
import { vi } from "vitest";
import * as AuthorFileEditorPlotEvent from "../../../extension/webview/cell_types/AuthorFileEditorPlotEvent";
import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as ComponentZoomController from "../../../extension/webview/view_controllers/component_zoom_controller";
import * as React from "react";
import * as monaco from "monaco-editor/editor/editor.api";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryAnnotationsIterator from "authordoc/iterators/story_annotations_iterator";
import type * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import type * as AuthorFileEditorCommandCards from "../../../extension/webview/author_editor_old/author_file_editor_command_cards";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT = `<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: character id="d1" title="Lia" -->

<!-- cell: plot id="p1" title="The door" edges="x1:e1>e2" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" characters="v1" words="c2:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`;

Vitest.describe("the event of a plot", () => {
    let posted: unknown[] = [];
    let onSelected: Vitest.Mock;
    let onDragStarted: Vitest.Mock;
    let onDragEnded: Vitest.Mock;

    interface WhatTheEventIsGiven {
        story: string;
        nodeId: string;
        passage: StoryAnnotationsIterator.StoryPassage | null;
        isSelected?: boolean;
        storyTextSelected?: StoryWordsIterator.StoryTextSpan | null;
        plotCellCommands?: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    }

    async function mountTheEvent(given: WhatTheEventIsGiven): Promise<void> {
        posted = [];
        onSelected = vi.fn();
        onDragStarted = vi.fn();
        onDragEnded = vi.fn();
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        const root = ReactDomClient.createRoot(container);
        const story = Storydoc.Document.deserialize(given.story);
        const plotCell = story.cellWithId("p1") as PlotCell.PlotCell;
        const plotNode = plotCell.getNodeById(given.nodeId);
        function sendToTheHost(message: unknown): void {
            posted.push(message);
        }
        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={given.plotCellCommands ?? []}
                    cellId="p1"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    sendMessagesToVscode={sendToTheHost}
                >
                    <AuthorFileEditorPlotEvent.AuthorFileEditorPlotEvent
                        story={story}
                        plotCellId="p1"
                        plotNode={plotNode}
                        passage={given.passage}
                        isSelected={given.isSelected ?? false}
                        storyTextSelected={given.storyTextSelected ?? null}
                        onSelected={onSelected}
                        onDragStarted={onDragStarted}
                        onDragEnded={onDragEnded}
                        sendMessagesToVscode={sendToTheHost}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });
    }

    async function dispatch(
        element: Element,
        eventType: string,
    ): Promise<void> {
        const event = new MouseEvent(eventType, { bubbles: true });
        await React.act(async () => {
            element.dispatchEvent(event);
        });
    }

    async function type(field: HTMLInputElement, said: string): Promise<void> {
        const setTheValue = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!.set!;
        const typed = new Event("input", { bubbles: true });
        await React.act(async () => {
            setTheValue.call(field, said);
            field.dispatchEvent(typed);
        });
    }

    Vitest.it("is drawn as a cell headed Event", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });

        const header = document.querySelector(
            ".author-file-editor-plot-event .card-header",
        )?.textContent;
        Vitest.expect(header).toBe("Event");
    });

    Vitest.it("shows its summary in its body", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });

        const summaryShown = document.querySelector(
            ".author-file-editor-plot-event .list-group .markdown-rendered p",
        )?.textContent;
        Vitest.expect(summaryShown).toBe("She finds the door.");
    });

    Vitest.it("summary rendered as markdown", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });

        Vitest.expect(document.getElementById("e1")!.innerHTML).toBe(
            "<p>She finds the door.</p>\n",
        );
    });

    Vitest.it(
        "is shown with its timestamp and the words that tell it",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });

            const timestampShown = document.querySelector<HTMLInputElement>(
                ".author-file-editor-plot-event .form-control",
            )?.value;
            const wordsShown = document.querySelector(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
            )?.textContent;
            Vitest.expect(timestampShown).toBe("1.1");
            Vitest.expect(wordsShown).toBe("the door.");
        },
    );

    Vitest.it(
        "says what goes in its timestamp before anything is written in it",
        async () => {
            await mountTheEvent({
                story: '<!-- cell: plot id="p1" title="The door" -->\n\n<ol>\n<li id="e1"></li>\n</ol>\n',
                nodeId: "e1",
                passage: null,
            });

            const placeholder = document.querySelector<HTMLInputElement>(
                ".author-file-editor-plot-event .form-control",
            )?.placeholder;
            Vitest.expect(placeholder).toBe("Story time");
        },
    );

    Vitest.it(
        "asks for its timestamp, and only that, to be changed as the author types it",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const timestampBox = document.querySelector<HTMLInputElement>(
                ".author-file-editor-plot-event .form-control",
            )!;

            await type(timestampBox, "2.1");

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "changePlotEvent",
                    commandArguments: {
                        annotationCellId: "p1",
                        nodeId: "e1",
                        field: "timestamp",
                        said: "2.1",
                    },
                },
            ]);
        },
    );

    Vitest.it("says so when the story does not tell it yet", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e2",
            passage: null,
        });

        const said = document.querySelector(
            ".author-file-editor-plot-event-story-text .author-file-editor-plot-event-untold",
        )?.textContent;
        const deleteTheStoryText = document.querySelector(
            ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-removed",
        );
        Vitest.expect(said).toBe("Not told in the story yet");
        Vitest.expect(deleteTheStoryText).toBeNull();
    });

    Vitest.it(
        "asks to be selected, and zooms on its words in the manuscript, when they are clicked",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const words = document.querySelector(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-shown",
            )!;

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await dispatch(words, "click");
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

            Vitest.expect(onSelected).toHaveBeenCalledOnce();
            Vitest.expect([posted, zoomed]).toEqual([[], [["c2", 8, 17]]]);
        },
    );

    Vitest.it(
        "asks for the event's words to be taken away from it",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const takeTheWordsAway = document.querySelector(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-passage-removed",
            )!;

            await dispatch(takeTheWordsAway, "click");

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "removeStoryTextFromPlotEvent",
                    commandArguments: { annotationCellId: "p1", nodeId: "e1" },
                },
            ]);
        },
    );

    Vitest.it("asks for the selected words to tell it", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e2",
            passage: null,
            storyTextSelected: {
                cellId: "c3",
                startCharacterOffsetInCell: 3,
                endCharacterOffsetInCell: 8,
            },
        });
        const tellTheEvent = document.querySelector(
            ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-assign",
        )!;

        await dispatch(tellTheEvent, "click");

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "assignStoryTextToPlotEvent",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "e2",
                    cellId: "c3",
                    startCharacterOffsetInCell: 3,
                    endCharacterOffsetInCell: 8,
                },
            },
        ]);
    });

    Vitest.it(
        "cannot be told with words until words are selected",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e2",
                passage: null,
            });

            const tellTheEvent = document.querySelector<HTMLButtonElement>(
                ".author-file-editor-plot-event-story-text .author-file-editor-story-annotation-assign",
            )!;
            Vitest.expect(tellTheEvent.disabled).toBe(true);
        },
    );

    Vitest.it.each([
        [
            "the place it happens in",
            ".author-file-editor-plot-event-place",
            ["The hall"],
        ],
        [
            "the characters in it",
            ".author-file-editor-plot-event-characters",
            ["Varn"],
        ],
    ])("shows %s by name", async (_, referencesShown, expected) => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });

        const named = [
            ...document.querySelectorAll(
                `${referencesShown} .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown`,
            ),
        ].map((reference) => reference.textContent);
        Vitest.expect(named).toEqual(expected);
    });

    Vitest.it.each([
        [
            "the places other than its own",
            ".author-file-editor-plot-event-place",
            ["The stairs"],
        ],
        [
            "the characters not in it yet",
            ".author-file-editor-plot-event-characters",
            ["Lia"],
        ],
    ])("offers %s", async (_, referencesShown, expected) => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });
        const chooseButton = document.querySelector(
            `${referencesShown} .author-file-editor-cell-reference-chosen`,
        )!;

        await dispatch(chooseButton, "click");

        const offered = [
            ...document.querySelectorAll(
                `${referencesShown} .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown`,
            ),
        ].map((reference) => reference.textContent);
        Vitest.expect(offered).toEqual(expected);
    });

    Vitest.it.each([
        [
            "the place chosen to be the event's",
            ".author-file-editor-plot-event-place",
            {
                type: "invoke",
                commandName: "changePlotEvent",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "e1",
                    field: "place",
                    said: "h2",
                },
            },
        ],
        [
            "the character chosen to be put in the event",
            ".author-file-editor-plot-event-characters",
            {
                type: "invoke",
                commandName: "addCharacterToPlotEvent",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "e1",
                    characterCellId: "d1",
                },
            },
        ],
    ])("asks for %s", async (_, referencesShown, asked) => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
        });
        const chooseButton = document.querySelector(
            `${referencesShown} .author-file-editor-cell-reference-chosen`,
        )!;
        await dispatch(chooseButton, "click");
        const chosen = document.querySelector(
            `${referencesShown} .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown`,
        )!;

        await dispatch(chosen, "click");

        Vitest.expect(posted).toEqual([asked]);
    });

    Vitest.it.each([
        [
            "out of its place",
            ".author-file-editor-plot-event-place",
            {
                type: "invoke",
                commandName: "changePlotEvent",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "e1",
                    field: "place",
                    said: "",
                },
            },
        ],
        [
            "a character out of it",
            ".author-file-editor-plot-event-characters",
            {
                type: "invoke",
                commandName: "removeCharacterFromPlotEvent",
                commandArguments: {
                    annotationCellId: "p1",
                    nodeId: "e1",
                    characterCellId: "v1",
                },
            },
        ],
    ])(
        "asks for the event to be taken %s",
        async (_, referencesShown, asked) => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const takeOut = document.querySelector(
                `${referencesShown} .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-removed`,
            )!;

            await dispatch(takeOut, "click");

            Vitest.expect(posted).toEqual([asked]);
        },
    );

    Vitest.it(
        "offers in its menu only what moves it or takes it out, none of the plot's commands",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
                plotCellCommands: [
                    {
                        commandName: "deleteCell",
                        buttonGroup: "cell",
                        iconClassName: "codicon codicon-trash",
                        tooltip: "Delete the section",
                    },
                ],
            });

            const offered = [
                ...document.querySelectorAll(
                    ".author-file-editor-plot-event [aria-label='Cell actions'] [aria-label]",
                ),
            ].map((action) => action.getAttribute("aria-label"));
            Vitest.expect(offered).toEqual([
                "Drag to move",
                "Take this event out of the trajectory",
            ]);
        },
    );

    Vitest.it("asks to be taken out of the trajectory", async () => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e2",
            passage: null,
        });
        const takeItOut = document.querySelector(
            ".author-file-editor-plot-event [aria-label='Take this event out of the trajectory']",
        )!;

        await dispatch(takeItOut, "click");

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "removeNodeFromPlot",
                commandArguments: { annotationCellId: "p1", nodeId: "e2" },
            },
        ]);
    });

    Vitest.it(
        "hands the drag on when dragged by its grip, and its end when let go",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const grip = document.querySelector(
                ".author-file-editor-plot-event [aria-label='Drag to move']",
            )!;

            await dispatch(grip, "dragstart");
            await dispatch(grip, "dragend");

            Vitest.expect(onDragStarted).toHaveBeenCalledOnce();
            Vitest.expect(onDragEnded).toHaveBeenCalledOnce();
        },
    );

    Vitest.it.each([
        { selected: "selected", isSelected: true, marked: true },
        { selected: "not selected", isSelected: false, marked: false },
    ])("is marked so while $selected", async ({ isSelected, marked }) => {
        await mountTheEvent({
            story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
            nodeId: "e1",
            passage: new StoryAnnotationsIterator.StoryPassage(
                "e1",
                "c2",
                8,
                17,
                "the door.",
            ),
            isSelected,
        });

        const isMarked = document
            .querySelector(".author-file-editor-plot-event")!
            .classList.contains("author-file-editor-plot-event-selected");
        Vitest.expect(isMarked).toBe(marked);
    });

    Vitest.it(
        "asks for its summary, and only that, to be changed as the author types it",
        async () => {
            await mountTheEvent({
                story: THE_DOOR_OPENED_BEFORE_THE_STORY_TELLS_IT,
                nodeId: "e1",
                passage: new StoryAnnotationsIterator.StoryPassage(
                    "e1",
                    "c2",
                    8,
                    17,
                    "the door.",
                ),
            });
            const summaryRendered = document.querySelector(
                ".author-file-editor-plot-event .markdown-rendered",
            )!;

            await dispatch(summaryRendered, "dblclick");
            const openEditors = monaco.editor.getEditors();
            const summaryEditor = openEditors[0];
            const endOfTheSummary = summaryEditor.getModel()!.getPositionAt(19);
            await React.act(async () => {
                summaryEditor.setPosition(endOfTheSummary);
                summaryEditor.trigger("keyboard", "type", { text: "!" });
            });

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "changePlotEvent",
                    commandArguments: {
                        annotationCellId: "p1",
                        nodeId: "e1",
                        field: "summary",
                        said: "She finds the door.!",
                    },
                },
            ]);
        },
    );
});
