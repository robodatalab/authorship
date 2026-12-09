import * as Vitest from "vitest";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the salient concepts the story holds", () => {
    const THE_DOOR = new SalientConceptCell.SalientConceptCell(
        "Door",
        [
            new SalientConceptCell.SalientConceptReference(
                "r1",
                new StoryWordRange.StoryWordRange("m1", 4, 15),
            ),
        ],
        "What she saw.",
        false,
        "k1",
    );

    function SelectsTheDoor() {
        const storyTextSelected =
            AuthorFileEditorCell.useAuthorFileEditorCellStoryTextSelected();
        const storyTextHighlights =
            AuthorFileEditorCell.useAuthorFileEditorCellStoryTextHighlights();
        return (
            <button
                className="test-select-the-door"
                data-highlights={JSON.stringify(storyTextHighlights ?? [])}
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

    Vitest.it(
        "highlights none of the words until a concept is selected",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_DOOR,
                ],
                cellDrawings: { markdown: () => <SelectsTheDoor /> },
            });

            Vitest.expect(highlightsDrawnOnTheStory()).toEqual([]);
        },
    );

    Vitest.it(
        "highlights the selected concept's words in its colour",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_DOOR,
                ],
                cellDrawings: { markdown: () => <SelectsTheDoor /> },
                storyAnnotationsSelected: {
                    "salient-concept": {
                        annotationCellId: "k1",
                        passageId: null,
                    },
                },
            });

            Vitest.expect(highlightsDrawnOnTheStory()).toEqual([
                {
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 15,
                    highlightColor: 0,
                    emphasized: false,
                },
            ]);
        },
    );

    Vitest.it("selects the words the author selected", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("The door opens.", "m1"),
                THE_DOOR,
            ],
            cellDrawings: { markdown: () => <SelectsTheDoor /> },
        });

        await CanvasTestHarness.click(
            document.querySelector(".test-select-the-door")!,
        );

        Vitest.expect([
            CanvasTestHarness.selectionShown(),
            CanvasTestHarness.posted,
        ]).toEqual([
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
