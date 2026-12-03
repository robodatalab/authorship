import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AssignStoryTextToSalientConcept from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_salient_concept";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as OpenStory from "./open_story";

function storyWithTheDoor(words: string) {
    return OpenStory.openStory(`
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" ${words} id="k1" -->

What she saw.
`);
}

Vitest.describe(
    "AssignStoryTextToSalientConceptCommand — assigns the selected words to a salient concept",
    () => {
        Vitest.it("assigns every word the selection touches", () => {
            const session = storyWithTheDoor("");
            vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
                "3f1c0e2a-0000-4000-8000-000000000001",
            );

            AssignStoryTextToSalientConcept.AssignStoryTextToSalientConceptCommand.deserialize(
                {
                    annotationCellId: "k1",
                    cellId: "c1",
                    startCharacterOffsetInCell: 5,
                    endCharacterOffsetInCell: 13,
                },
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                references: [
                    new SalientConceptCell.SalientConceptReference(
                        "3f1c0e2a-0000-4000-8000-000000000001",
                        new StoryWordRange.StoryWordRange("c1", 4, 17),
                    ),
                ],
            });
        });

        Vitest.it("adds them to the words the concept already holds", () => {
            const session = storyWithTheDoor('words="r1:c1:0-3"');
            vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
                "3f1c0e2a-0000-4000-8000-000000000001",
            );

            AssignStoryTextToSalientConcept.AssignStoryTextToSalientConceptCommand.deserialize(
                {
                    annotationCellId: "k1",
                    cellId: "c1",
                    startCharacterOffsetInCell: 5,
                    endCharacterOffsetInCell: 13,
                },
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                references: [
                    new SalientConceptCell.SalientConceptReference(
                        "r1",
                        new StoryWordRange.StoryWordRange("c1", 0, 3),
                    ),
                    new SalientConceptCell.SalientConceptReference(
                        "3f1c0e2a-0000-4000-8000-000000000001",
                        new StoryWordRange.StoryWordRange("c1", 4, 17),
                    ),
                ],
            });
        });

        Vitest.it(
            "leaves the words as they are when they are assigned already",
            () => {
                const session = storyWithTheDoor('words="r1:c1:4-17"');

                AssignStoryTextToSalientConcept.AssignStoryTextToSalientConceptCommand.deserialize(
                    {
                        annotationCellId: "k1",
                        cellId: "c1",
                        startCharacterOffsetInCell: 5,
                        endCharacterOffsetInCell: 13,
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [
                        new SalientConceptCell.SalientConceptReference(
                            "r1",
                            new StoryWordRange.StoryWordRange("c1", 4, 17),
                        ),
                    ],
                });
            },
        );

        Vitest.it("assigns nothing when the selection touches no word", () => {
            const session = storyWithTheDoor("");

            AssignStoryTextToSalientConcept.AssignStoryTextToSalientConceptCommand.deserialize(
                {
                    annotationCellId: "k1",
                    cellId: "c1",
                    startCharacterOffsetInCell: 3,
                    endCharacterOffsetInCell: 4,
                },
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                references: [],
            });
        });
    },
);
