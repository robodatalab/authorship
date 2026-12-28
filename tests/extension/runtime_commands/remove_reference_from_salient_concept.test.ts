import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as RemoveReferenceFromSalientConcept from "../../../extension/vscode_runtime/runtime_commands/remove_reference_from_salient_concept";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "RemoveReferenceFromSalientConceptCommand — takes a reference out of a salient concept",
    () => {
        Vitest.it(
            "removes the reference it was asked to and keeps the others",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" words="r1:c1:4-7, r2:c1:8-17" id="k1" -->

What she saw.
`,
                );

                new RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand(
                    "k1",
                    "r2",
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
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" words="r1:c1:12-17, r2:c1:4-7, r3:c1:0-3" id="k1" -->

What she saw.
`,
                );

                new RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand(
                    "k1",
                    "r2",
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
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" words="r1:c1:8-17, r2:c1:8-17" id="k1" -->

What she saw.
`,
                );

                new RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand(
                    "k1",
                    "r2",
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
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept title="Door" words="r1:c1:8-17" id="k1" -->

What she saw.
`,
                );

                new RemoveReferenceFromSalientConcept.RemoveReferenceFromSalientConceptCommand(
                    "k1",
                    "r1",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("k1")).toMatchObject({
                    references: [],
                });
            },
        );
    },
);
