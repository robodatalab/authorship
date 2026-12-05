import * as Vitest from "vitest";

import * as RemoveReferenceFromSalientConcept from "../../../extension/vscode_runtime/runtime_commands/remove_reference_from_salient_concept";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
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
                const session = storyWithTheDoor("r1:c1:4-7, r2:c1:8-17");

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
                            new StoryWordRange.StoryWordRange("c1", 4, 7),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "keeps the references it was not asked to remove in the order they are written",
            () => {
                const session = storyWithTheDoor(
                    "r1:c1:12-17, r2:c1:4-7, r3:c1:0-3",
                );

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
                            new StoryWordRange.StoryWordRange("c1", 12, 17),
                        ),
                        new SalientConceptCell.SalientConceptReference(
                            "r3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "keeps a reference to the same words as the one it removes",
            () => {
                const session = storyWithTheDoor("r1:c1:8-17, r2:c1:8-17");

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
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "leaves the concept without words once its last reference is removed",
            () => {
                const session = storyWithTheDoor("r1:c1:8-17");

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
