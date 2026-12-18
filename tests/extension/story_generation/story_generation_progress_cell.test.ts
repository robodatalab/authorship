import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationProgressCell from "../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";

Vitest.describe(
    "StoryGenerationProgressCell — read back from the story it is written to",
    () => {
        Vitest.it(
            "with the state of every stage and the cells of the active stage",
            () => {
                const progressCell =
                    new StoryGenerationProgressCell.StoryGenerationProgressCell(
                        [
                            new StoryGenerationProgressCell.StoryGenerationStage(
                                "concepts",
                                StoryGenerationProgressCell
                                    .StoryGenerationStageState.Done,
                            ),
                            new StoryGenerationProgressCell.StoryGenerationStage(
                                "plots",
                                StoryGenerationProgressCell
                                    .StoryGenerationStageState.AwaitingReview,
                            ),
                            new StoryGenerationProgressCell.StoryGenerationStage(
                                "mesh",
                                StoryGenerationProgressCell
                                    .StoryGenerationStageState.NotDone,
                            ),
                        ],
                        ["k1", "k2"],
                        ["c1"],
                        false,
                        false,
                        "g1",
                    );
                const document = new Storydoc.Document([progressCell]);
                const story = document.serialize();

                const documentReadBack = Storydoc.Document.deserialize(story);

                Vitest.expect(documentReadBack).toEqual(document);
            },
        );

        Vitest.it("with no stage started yet", () => {
            const progressCell =
                new StoryGenerationProgressCell.StoryGenerationProgressCell(
                    [],
                    [],
                    [],
                    false,
                    false,
                    "g1",
                );
            const document = new Storydoc.Document([progressCell]);
            const story = document.serialize();

            const documentReadBack = Storydoc.Document.deserialize(story);

            Vitest.expect(documentReadBack).toEqual(document);
        });

        Vitest.it("folded", () => {
            const progressCell =
                new StoryGenerationProgressCell.StoryGenerationProgressCell(
                    [],
                    [],
                    [],
                    true,
                    false,
                    "g1",
                );
            const document = new Storydoc.Document([progressCell]);
            const story = document.serialize();

            const documentReadBack = Storydoc.Document.deserialize(story);

            Vitest.expect(documentReadBack).toEqual(document);
        });

        Vitest.it("finished", () => {
            const progressCell =
                new StoryGenerationProgressCell.StoryGenerationProgressCell(
                    [
                        new StoryGenerationProgressCell.StoryGenerationStage(
                            "concepts",
                            StoryGenerationProgressCell
                                .StoryGenerationStageState.Done,
                        ),
                    ],
                    [],
                    [],
                    false,
                    true,
                    "g1",
                );
            const document = new Storydoc.Document([progressCell]);
            const story = document.serialize();

            const documentReadBack = Storydoc.Document.deserialize(story);

            Vitest.expect(documentReadBack).toEqual(document);
        });
    },
);

Vitest.describe("StoryGenerationProgressCell — the active stage", () => {
    Vitest.it("is the first of the stages given that is not done", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "outline",
                    StoryGenerationProgressCell.StoryGenerationStageState.Done,
                ),
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "draft",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .AwaitingReview,
                ),
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "polish",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .NotDone,
                ),
            ]);

        Vitest.expect(
            progressCell.activeStageId(["outline", "draft", "polish"]),
        ).toBe("draft");
    });

    Vitest.it("is the first of the stages given when none has run", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell();

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            "outline",
        );
    });

    Vitest.it("is never a stage that is not given", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "notes",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .NotDone,
                ),
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "outline",
                    StoryGenerationProgressCell.StoryGenerationStageState.Done,
                ),
            ]);

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            "draft",
        );
    });

    Vitest.it("is none once every stage given is done", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "outline",
                    StoryGenerationProgressCell.StoryGenerationStageState.Done,
                ),
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "draft",
                    StoryGenerationProgressCell.StoryGenerationStageState.Done,
                ),
            ]);

        Vitest.expect(progressCell.activeStageId(["outline", "draft"])).toBe(
            null,
        );
    });
});

Vitest.describe("StoryGenerationProgressCell — setting a stage's state", () => {
    Vitest.it("changes the state of a stage it has", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "concepts",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .AwaitingReview,
                ),
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "plots",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .NotDone,
                ),
            ]);

        progressCell.setStageState(
            "concepts",
            StoryGenerationProgressCell.StoryGenerationStageState.Done,
        );

        Vitest.expect(progressCell.stages).toEqual([
            new StoryGenerationProgressCell.StoryGenerationStage(
                "concepts",
                StoryGenerationProgressCell.StoryGenerationStageState.Done,
            ),
            new StoryGenerationProgressCell.StoryGenerationStage(
                "plots",
                StoryGenerationProgressCell.StoryGenerationStageState.NotDone,
            ),
        ]);
    });

    Vitest.it("adds a stage it has none of", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "concepts",
                    StoryGenerationProgressCell.StoryGenerationStageState.Done,
                ),
            ]);

        progressCell.setStageState(
            "plots",
            StoryGenerationProgressCell.StoryGenerationStageState
                .AwaitingReview,
        );

        Vitest.expect(progressCell.stages).toEqual([
            new StoryGenerationProgressCell.StoryGenerationStage(
                "concepts",
                StoryGenerationProgressCell.StoryGenerationStageState.Done,
            ),
            new StoryGenerationProgressCell.StoryGenerationStage(
                "plots",
                StoryGenerationProgressCell.StoryGenerationStageState
                    .AwaitingReview,
            ),
        ]);
    });
});

Vitest.describe("StoryGenerationProgressCell — reading a stage's state", () => {
    Vitest.it("gives the state recorded for the stage", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "outline",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .AwaitingReview,
                ),
            ]);

        Vitest.expect(progressCell.getStageState("outline")).toBe(
            StoryGenerationProgressCell.StoryGenerationStageState
                .AwaitingReview,
        );
    });

    Vitest.it("is not done for a stage that has never run", () => {
        const progressCell =
            new StoryGenerationProgressCell.StoryGenerationProgressCell();

        Vitest.expect(progressCell.getStageState("outline")).toBe(
            StoryGenerationProgressCell.StoryGenerationStageState.NotDone,
        );
    });
});
