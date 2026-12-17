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

Vitest.describe("StoryGenerationProgressCell — the active stage", () => {
    Vitest.it("is the first of the stages given that is not done", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: outline: True
stage: draft: Review
stage: polish: False
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        Vitest.expect(
            progressCell.activeStageId(["outline", "draft", "polish"]),
        ).toBe("draft");
    });

    Vitest.it("is the first of the stages given when none has run", () => {
        const document = Storydoc.Document.deserialize(
            '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n',
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            "outline",
        );
    });

    Vitest.it("is never a stage that is not given", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: notes: False
stage: outline: True
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            "draft",
        );
    });

    Vitest.it("is none once every stage given is done", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: outline: True
stage: draft: True
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            null,
        );
    });
});

Vitest.describe("StoryGenerationProgressCell — setting a stage's state", () => {
    Vitest.it("writes over the stage's line", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        progressCell.setStageState(
            "concepts",
            StoryGenerationProgressCell.StoryGenerationStageState.Done,
        );

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
finished: False
`);
    });

    Vitest.it("writes a line for a stage that has none", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        progressCell.setStageState(
            "plots",
            StoryGenerationProgressCell.StoryGenerationStageState
                .AwaitingReview,
        );

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: Review
finished: False
`);
    });
});

Vitest.describe("StoryGenerationProgressCell — the managed cells", () => {
    Vitest.it("are written over", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: c1, k1
`,
        );
        const progressCell = document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;

        progressCell.managedCells = ["k1"];

        Vitest.expect(document.serialize())
            .toBe(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: k1
finished: False
`);
    });
});
