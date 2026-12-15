import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationProgressCell from "../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";

Vitest.describe("StoryGenerationProgressCell — read from a story", () => {
    Vitest.it("with the state of every stage and the cells generated", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: Review
stage: mesh: False
proposed by the stage: c1, k1
`,
        );

        Vitest.expect(document.cells).toEqual([
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "plots",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .AwaitingReview,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "mesh",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .NotDone,
                    ),
                ],
                ["c1", "k1"],
                false,
                false,
                "g1",
            ),
        ]);
    });

    Vitest.it("with stages the generation no longer runs", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
stage: concepts: True
stage: cast: True
`,
        );

        Vitest.expect(document.cells).toEqual([
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concept titles",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "cast",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                ],
                [],
                false,
                false,
                "g1",
            ),
        ]);
    });

    Vitest.it("with no stage started yet", () => {
        const document = Storydoc.Document.deserialize(
            '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n',
        );

        Vitest.expect(document.cells).toEqual([
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [],
                [],
                false,
                false,
                "g1",
            ),
        ]);
    });

    Vitest.it("folded", () => {
        const document = Storydoc.Document.deserialize(
            '<!-- cell: GeneratedDocumentCheckpoint id="g1" folded="true" -->\n',
        );

        Vitest.expect(document.cells).toEqual([
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [],
                [],
                true,
                false,
                "g1",
            ),
        ]);
    });

    Vitest.it("finished", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
finished: True
`,
        );

        Vitest.expect(document.cells).toEqual([
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                ],
                [],
                false,
                true,
                "g1",
            ),
        ]);
    });
});

Vitest.describe("StoryGenerationProgressCell — written to a story", () => {
    Vitest.it("with the state of every stage and the cells generated", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "plots",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .AwaitingReview,
                    ),
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "mesh",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .NotDone,
                    ),
                ],
                ["c1", "k1"],
                false,
                false,
                "g1",
            );

        const document = new Storydoc.Document([progressCell]);

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: Review
stage: mesh: False
proposed by the stage: c1, k1
finished: False
`);
    });

    Vitest.it("with no cells generated", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                ],
                [],
                false,
                false,
                "g1",
            );

        const document = new Storydoc.Document([progressCell]);

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
finished: False
`);
    });

    Vitest.it("with no stage started yet", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [],
                [],
                false,
                false,
                "g1",
            );

        const document = new Storydoc.Document([progressCell]);

        Vitest.expect(document.serialize()).toBe(
            '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nfinished: False\n',
        );
    });

    Vitest.it("finished", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell(
                [
                    new StoryGenerationProgressCell.StoryGenerationStage(
                        "concepts",
                        StoryGenerationProgressCell.StoryGenerationStageState
                            .Done,
                    ),
                ],
                [],
                false,
                true,
                "g1",
            );

        const document = new Storydoc.Document([progressCell]);

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
finished: True
`);
    });
});
