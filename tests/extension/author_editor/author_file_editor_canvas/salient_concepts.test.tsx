import { describe, expect, it } from "vitest";
import {
    useAuthorFileEditorCellStoryTextHighlights,
    useAuthorFileEditorCellStoryTextSelected,
    useAuthorFileEditorCellStoryTextShown,
} from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import {
    SalientConceptCell,
    SalientConceptReference,
} from "authordoc/cells/salient_concept_cell";
import { StoryWordRange } from "authordoc/cells/story_word_range";
import {
    markdownCell,
    selectionShown,
    mountCanvas,
    click,
    posted,
} from "./canvas_test_harness";

describe("the salient concepts the story holds", () => {
    const THE_DOOR = new SalientConceptCell(
        "Door",
        [new SalientConceptReference("r1", new StoryWordRange(1, 2))],
        "What she saw.",
        false,
        null,
        "k1",
    );

    function SelectsTheDoor() {
        const storyTextSelected = useAuthorFileEditorCellStoryTextSelected();
        const storyTextHighlights =
            useAuthorFileEditorCellStoryTextHighlights();
        const { storyTextShown } = useAuthorFileEditorCellStoryTextShown();
        return (
            <button
                className="test-select-the-door"
                data-highlights={JSON.stringify(storyTextHighlights ?? [])}
                data-shown={JSON.stringify(storyTextShown ?? null)}
                onClick={() => storyTextSelected(4, 8)}
            />
        );
    }

    function highlightsDrawnOnTheStory(): unknown {
        return JSON.parse(
            (document.querySelector(".test-select-the-door") as HTMLElement)
                .dataset.highlights!,
        );
    }

    it("highlights none of the words until a concept is selected", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_DOOR],
            cellDrawings: { markdown: () => <SelectsTheDoor /> },
        });

        expect(highlightsDrawnOnTheStory()).toEqual([]);
    });

    it("highlights the selected concept's words in its colour", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_DOOR],
            cellDrawings: { markdown: () => <SelectsTheDoor /> },
            storyAnnotationsSelected: {
                "salient-concept": { annotationCellId: "k1", passageId: null },
            },
        });

        expect(highlightsDrawnOnTheStory()).toEqual([
            {
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 15,
                highlightColor: 0,
                emphasized: false,
            },
        ]);
    });

    it("shows the cell the words the host asks to be shown", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_DOOR],
            cellDrawings: { markdown: () => <SelectsTheDoor /> },
            storyTextShown: {
                cellId: "m1",
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 15,
            },
        });

        expect(
            JSON.parse(
                (document.querySelector(".test-select-the-door") as HTMLElement)
                    .dataset.shown!,
            ),
        ).toEqual({
            cellId: "m1",
            startCharacterOffsetInCell: 4,
            endCharacterOffsetInCell: 15,
        });
    });

    it("selects the words the author selected", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_DOOR],
            cellDrawings: { markdown: () => <SelectsTheDoor /> },
        });

        await click(document.querySelector(".test-select-the-door")!);

        expect([selectionShown(), posted]).toEqual([
            {
                storyAnnotationsSelected: {},
                storyTextSelected: {
                    cellId: "m1",
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 8,
                },
            },
            [],
        ]);
    });
});
