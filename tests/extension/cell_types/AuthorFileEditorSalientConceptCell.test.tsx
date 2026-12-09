import * as Vitest from "vitest";
import { vi } from "vitest";
import * as AuthorFileEditorSalientConceptCell from "../../../extension/webview/cell_types/AuthorFileEditorSalientConceptCell";
import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as AuthorFileEditorSelectionFence from "../../../extension/webview/author_editor_old/AuthorFileEditorSelectionFence";
import * as ComponentZoomController from "../../../extension/webview/view_controllers/component_zoom_controller";
import * as React from "react";
import * as monaco from "monaco-editor/editor/editor.api";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import type * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const THE_STORY = `<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`;

const THE_DOOR = `<!-- cell: salient-concept id="k1" title="The door" -->

She finds the door.
`;

const THE_DOOR_ON_BOTH_PASSAGES = `<!-- cell: salient-concept id="k1" title="The door" words="r1:c2:8-17, r2:c3:9-18" -->

She finds the door.
`;

const THE_DOOR_ON_ITS_PASSAGE = `<!-- cell: salient-concept id="k1" title="The door" words="r1:c2:8-17" -->

She finds the door.
`;

Vitest.describe("a salient concept cell", () => {
    let posted: unknown[] = [];
    let selected: unknown[] = [];
    let root: ReactDomClient.Root;

    interface WhatTheCellIsGiven {
        story: string;
        isShownInTheManuscript?: boolean;
        referenceIdSelected?: string | null;
        storyTextSelected?: StoryWordsIterator.StoryTextSpan | null;
    }

    async function mountSalientConcepts(
        options: WhatTheCellIsGiven,
    ): Promise<void> {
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
                            "salient-concept": {
                                annotationCellId: options.isShownInTheManuscript
                                    ? "k1"
                                    : null,
                                passageId: options.referenceIdSelected ?? null,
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
                    <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                        cell={
                            story.cellWithId(
                                "k1",
                            ) as SalientConceptCell.SalientConceptCell
                        }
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

    Vitest.it(
        "shows the concept's title, description and references",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR_ON_ITS_PASSAGE].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: null,
            });

            const titleShown =
                document.querySelector<HTMLInputElement>(
                    ".form-control",
                )!.value;
            const descriptionShown = document.querySelector(
                ".markdown-rendered p",
            )?.textContent;
            const referenceShown = document.querySelector(
                ".author-file-editor-story-annotation-passage-shown",
            )?.textContent;
            Vitest.expect(titleShown).toBe("The door");
            Vitest.expect(descriptionShown).toBe("She finds the door.");
            Vitest.expect(referenceShown).toBe("the door.");
        },
    );

    Vitest.it(
        "asks for the concept's title to be replaced as the author types it",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: null,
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
                        cell: '<!-- cell: salient-concept id="k1" title="The doors" -->\n\nShe finds the door.\n',
                    },
                },
            ]);
        },
    );

    Vitest.it("lists the references newest first", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
            referenceIdSelected: null,
        });

        const referencesShown = [
            ...document.querySelectorAll(
                ".author-file-editor-story-annotation-passage-shown",
            ),
        ].map((reference) => reference.textContent);
        Vitest.expect(referencesShown).toEqual(["the bell.", "the door."]);
    });

    Vitest.it("keeps two references to the same words apart", async () => {
        const reactSaid = vi.spyOn(console, "error");

        await mountSalientConcepts({
            story: [
                THE_STORY,
                '<!-- cell: salient-concept id="k1" title="The door" words="r1:c2:8-17, r2:c2:8-17" -->\n',
            ].join("\n"),
            isShownInTheManuscript: true,
            referenceIdSelected: null,
        });

        Vitest.expect(reactSaid).not.toHaveBeenCalled();
    });

    Vitest.it(
        "selects the second reference listed, and zooms on its words in the manuscript",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: null,
            });
            const secondReference = document.querySelectorAll(
                ".author-file-editor-story-annotation-passage-shown",
            )[1];

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await click(secondReference);
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

            Vitest.expect([selected, posted, zoomed]).toEqual([
                [{ cellKind: "salient-concept", passageId: "r1" }],
                [],
                [["c2", 8, 17]],
            ]);
        },
    );

    Vitest.it("marks the reference selected", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
            referenceIdSelected: "r1",
        });

        const referencesMarked = [
            ...document.querySelectorAll(
                ".author-file-editor-story-annotation-passage-shown",
            ),
        ].map((reference) => reference.getAttribute("aria-pressed"));
        Vitest.expect(referencesMarked).toEqual(["false", "true"]);
    });

    Vitest.it.each([
        {
            concept: "once a reference above it is taken out",
            words: "r2:c3:9-18",
            referencesMarked: ["true"],
        },
        {
            concept: "once the reference selected is taken out",
            words: "r1:c2:8-17",
            referencesMarked: ["false"],
        },
    ])(
        "marks the reference selected, and only that reference, $concept",
        async ({ words, referencesMarked }) => {
            await mountSalientConcepts({
                story: [
                    THE_STORY,
                    `<!-- cell: salient-concept id="k1" title="The door" words="${words}" -->\n`,
                ].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: "r2",
            });

            const referencesShownMarked = [
                ...document.querySelectorAll(
                    ".author-file-editor-story-annotation-passage-shown",
                ),
            ].map((reference) => reference.getAttribute("aria-pressed"));
            Vitest.expect(referencesShownMarked).toEqual(referencesMarked);
        },
    );

    Vitest.it(
        "asks for a reference to be taken out of the concept",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR_ON_ITS_PASSAGE].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: null,
            });
            const removeButton = document.querySelector(
                ".author-file-editor-story-annotation-passage-removed",
            )!;

            await click(removeButton);

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "removeReferenceFromSalientConcept",
                    commandArguments: {
                        annotationCellId: "k1",
                        referenceId: "r1",
                    },
                },
            ]);
        },
    );

    Vitest.it("cannot assign anything until words are selected", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR].join("\n"),
            isShownInTheManuscript: true,
            referenceIdSelected: null,
        });

        const assignButton = document.querySelector<HTMLButtonElement>(
            ".author-file-editor-story-annotation-assign",
        )!;
        Vitest.expect(assignButton.disabled).toBe(true);
    });

    Vitest.it(
        "asks for the selected words to be assigned to the selected concept",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR].join("\n"),
                isShownInTheManuscript: true,
                referenceIdSelected: null,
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
                    commandName: "assignStoryTextToSalientConcept",
                    commandArguments: {
                        annotationCellId: "k1",
                        cellId: "m1",
                        startCharacterOffsetInCell: 4,
                        endCharacterOffsetInCell: 8,
                    },
                },
            ]);
        },
    );

    Vitest.it.each([
        ["highlighted, while they are not", false, "k1"],
        ["no longer highlighted, while they are", true, null],
    ])(
        "asks for its words in the manuscript to be %s",
        async (_, isShownInTheManuscript, annotationCellId) => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript,
            });
            const shownInTheManuscript = document.querySelector(
                "[aria-label='Cell actions'] [aria-pressed]",
            )!;

            await click(shownInTheManuscript);

            Vitest.expect([selected, posted]).toEqual([
                [{ cellKind: "salient-concept", annotationCellId }],
                [],
            ]);
        },
    );

    Vitest.it(
        "draws the button that highlights its words in the cell's menu",
        async () => {
            await mountSalientConcepts({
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
        "asks for its words to be highlighted before a reference of it is selected, while they are not",
        async () => {
            await mountSalientConcepts({
                story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
                isShownInTheManuscript: false,
            });
            const secondReference = document.querySelectorAll(
                ".author-file-editor-story-annotation-passage-shown",
            )[1];

            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);

            await click(secondReference);
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();

            Vitest.expect([selected, posted, zoomed]).toEqual([
                [
                    { cellKind: "salient-concept", annotationCellId: "k1" },
                    { cellKind: "salient-concept", passageId: "r1" },
                ],
                [],
                [["c2", 8, 17]],
            ]);
        },
    );
});

Vitest.describe("AuthorFileEditorSalientConceptCell", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
        vi.restoreAllMocks();
    });

    Vitest.it("description rendered as markdown", async () => {
        const cell = new SalientConceptCell.SalientConceptCell(
            "",
            [],
            "# Header 1\nThis is regular text",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);

        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                        cell={cell}
                        story={story}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("typed description sent to the runtime", async () => {
        const cell = new SalientConceptCell.SalientConceptCell(
            "",
            [],
            "111 222 333",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);
        const sentMessages: unknown[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                        cell={cell}
                        story={story}
                        sendMessagesToVscode={(message) => {
                            sentMessages.push(message);
                        }}
                    />
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });
        await React.act(async () => {
            document
                .getElementById("tested-component")!
                .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        });
        const openEditors = monaco.editor.getEditors();

        await React.act(async () => {
            openEditors[0].trigger("keyboard", "type", { text: "!" });
        });

        Vitest.expect(sentMessages).toEqual([
            {
                type: "typed",
                cellId: "tested-component",
                markdown: "!111 222 333",
            },
        ]);
    });

    Vitest.it("find matches highlighted", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);
        const cell = new SalientConceptCell.SalientConceptCell(
            "",
            [],
            "111 222 333",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);
        const findMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 0,
            endCharacterOffsetInCell: 3,
            wordsInTheCell: "111",
            isVisible: true,
        };
        const currentFindMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 8,
            endCharacterOffsetInCell: 11,
            wordsInTheCell: "333",
            isVisible: true,
        };

        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <AuthorFileEditorCell.AuthorFileEditorCellState
                        cellCommands={[]}
                        cellId="tested-component"
                        cellIsFolded={false}
                        timesTheHostWroteIt={0}
                        findMatches={[findMatch, currentFindMatch]}
                        currentFindMatch={currentFindMatch}
                        sendMessagesToVscode={() => undefined}
                    >
                        <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                            cell={cell}
                            story={story}
                            sendMessagesToVscode={() => undefined}
                        />
                    </AuthorFileEditorCell.AuthorFileEditorCellState>
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });

        const highlights = document.querySelectorAll(
            ".author-file-editor-find-match",
        );
        const highlightsHtml = Array.from(
            highlights,
            (highlight) => highlight.outerHTML,
        );
        Vitest.expect(highlightsHtml).toEqual([
            '<div class="author-file-editor-find-match" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            '<div class="author-file-editor-find-match author-file-editor-find-match-current" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        ]);
    });
});
