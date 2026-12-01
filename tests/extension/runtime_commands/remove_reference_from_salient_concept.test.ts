import * as Vitest from "vitest";

import * as RemoveReferenceFromSalientConcept from "../../../extension/vscode_runtime/runtime_commands/remove_reference_from_salient_concept";
import * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/cells/story_word_range";
import * as OpenStory from "./open_story";

function storyWithTheDoor(words: string) {
    return OpenStory.openStory(`
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" words="${words}" id="k1" -->

What she saw.
`);
}

Vitest.describe(
    "RemoveReferenceFromSalientConceptCommand — takes a reference out of a salient concept",
    () => {
        Vitest.it(
            "removes the reference it was asked to and keeps the others",
            () => {
                const session = storyWithTheDoor("r1:1-1, r2:2-3");

                RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand.deserialize(
                    {
                        annotationCellId: "k1",
                        referenceId: "r2",
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [
                        new SalientConceptCell.SalientConceptReference(
                            "r1",
                            new StoryWordRange.StoryWordRange(1, 1),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "keeps the references it was not asked to remove in the order they are written",
            () => {
                const session = storyWithTheDoor("r1:3-3, r2:1-1, r3:0-0");

                RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand.deserialize(
                    {
                        annotationCellId: "k1",
                        referenceId: "r2",
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [
                        new SalientConceptCell.SalientConceptReference(
                            "r1",
                            new StoryWordRange.StoryWordRange(3, 3),
                        ),
                        new SalientConceptCell.SalientConceptReference(
                            "r3",
                            new StoryWordRange.StoryWordRange(0, 0),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "keeps a reference to the same words as the one it removes",
            () => {
                const session = storyWithTheDoor("r1:2-3, r2:2-3");

                RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand.deserialize(
                    {
                        annotationCellId: "k1",
                        referenceId: "r2",
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [
                        new SalientConceptCell.SalientConceptReference(
                            "r1",
                            new StoryWordRange.StoryWordRange(2, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "leaves the concept without words once its last reference is removed",
            () => {
                const session = storyWithTheDoor("r1:2-3");

                RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand.deserialize(
                    {
                        annotationCellId: "k1",
                        referenceId: "r1",
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [],
                });
            },
        );
    },
);
