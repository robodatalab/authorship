import * as Vitest from "vitest";
import { vi } from "vitest";
import * as MonacoEditorDouble from "../markdown/monaco_editor_double";
import * as AuthorFileEditorSalientConceptCell from "../../../extension/webview/cell_types/AuthorFileEditorSalientConceptCell";
import * as AuthorFileEditorSelectionFence from "../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import * as MarkdownEditorMediator from "../../../extension/webview/markdown/MarkdownEditorMediator";
import * as CellZoomController from "../../../extension/webview/controllers/cell_zoom_controller";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import type * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import type * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";

vi.mock(
    "monaco-editor/editor/contrib/multicursor/browser/multicursor.js",
    () => ({}),
);
vi.mock("monaco-editor/languages/definitions/markdown/markdown.js", () => ({
    conf: {},
    language: {},
}));
vi.mock("monaco-editor/editor/editor.api", async () =>
    MonacoEditorDouble.monacoEditorApi(),
);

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

    async function mountSalientConcepts(options: WhatTheCellIsGiven): Promise<void> {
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
                        selectTheStoryAnnotation: (cellKind, annotationCellId) =>
                            selected.push({ cellKind, annotationCellId }),
                        selectThePassage: (cellKind, passageId) =>
                            selected.push({ cellKind, passageId }),
                        selectTheStoryText: (storyTextSelected) =>
                            selected.push(storyTextSelected),
                    }}
                >
                    <MarkdownEditorMediator.MarkdownEditorMediator onEditingTheCell={() => undefined}>
                        <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                            cell={story.cellWithId("k1") as SalientConceptCell.SalientConceptCell}
                            story={story}
                            sendMessagesToVscode={(message) => posted.push(message)}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionContext.Provider>,
            );
        });
    }

    async function click(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });
    }

    Vitest.it("shows the concept's title, description and references", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_ITS_PASSAGE].join("\n"),
            isShownInTheManuscript: true,
                referenceIdSelected: null,
        });

        const titleShown = document.querySelector<HTMLInputElement>(
            ".author-file-editor-cell-field-input",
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
    });

    Vitest.it("asks for the concept's title to be replaced as the author types it", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR].join("\n"),
            isShownInTheManuscript: true,
                referenceIdSelected: null,
        });
        const titleBox = document.querySelector<HTMLInputElement>(
            ".author-file-editor-cell-field-input",
        )!;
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
    });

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

    Vitest.it("selects the second reference listed, and zooms on its words in the manuscript", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: true,
                referenceIdSelected: null,
        });
        const secondReference = document.querySelectorAll(
            ".author-file-editor-story-annotation-passage-shown",
        )[1];

        const zoomOnCellText = vi
            .spyOn(CellZoomController.CellZoomController, "zoomOnCellText")
            .mockImplementation(() => undefined);

        await click(secondReference);
        const zoomed = [...zoomOnCellText.mock.calls];
        zoomOnCellText.mockRestore();

        Vitest.expect([selected, posted, zoomed]).toEqual([
            [{ cellKind: "salient-concept", passageId: "r1" }],
            [],
            [["c2", 8, 17]],
        ]);
    });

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

    Vitest.it("asks for a reference to be taken out of the concept", async () => {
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
    });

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

    Vitest.it("asks for the selected words to be assigned to the selected concept", async () => {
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
    });

    Vitest.it.each([
        ["highlighted, while they are not", false, "k1"],
        ["no longer highlighted, while they are", true, null],
    ])("asks for its words in the manuscript to be %s", async (_, isShownInTheManuscript, annotationCellId) => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript,
        });
        const shownInTheManuscript = document.querySelector(
            ".author-file-editor-story-annotation-shown-in-the-manuscript",
        )!;

        await click(shownInTheManuscript);

        Vitest.expect([selected, posted]).toEqual([
            [{ cellKind: "salient-concept", annotationCellId }],
            [],
        ]);
    });

    Vitest.it("draws the button that highlights its words in the cell's menu, not next to its title", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: false,
        });

        const inTheMenu = document.querySelectorAll(
            ".author-file-editor-cell-actions [aria-label='Highlight its words in the manuscript']",
        ).length;
        const nextToTheTitle = document.querySelectorAll(
            ".author-file-editor-cell-header [aria-label='Highlight its words in the manuscript']",
        ).length;
        Vitest.expect([inTheMenu, nextToTheTitle]).toEqual([1, 0]);
    });

    Vitest.it("asks for its words to be highlighted before a reference of it is selected, while they are not", async () => {
        await mountSalientConcepts({
            story: [THE_STORY, THE_DOOR_ON_BOTH_PASSAGES].join("\n"),
            isShownInTheManuscript: false,
        });
        const secondReference = document.querySelectorAll(
            ".author-file-editor-story-annotation-passage-shown",
        )[1];

        const zoomOnCellText = vi
            .spyOn(CellZoomController.CellZoomController, "zoomOnCellText")
            .mockImplementation(() => undefined);

        await click(secondReference);
        const zoomed = [...zoomOnCellText.mock.calls];
        zoomOnCellText.mockRestore();

        Vitest.expect([selected, posted, zoomed]).toEqual([
            [
                { cellKind: "salient-concept", annotationCellId: "k1" },
                { cellKind: "salient-concept", passageId: "r1" },
            ],
            [],
            [["c2", 8, 17]],
        ]);
    });

});
