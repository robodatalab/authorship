import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as ReviewTheSuggestion from "../../../extension/vscode_runtime/runtime_commands/review_the_suggestion";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as OpenStory from "../runtime_commands/open_story";
import * as Vscode from "../vscode";

const NOTHING_GENERATED = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`;

const GENERATED_BY_THE_SERVER = `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother's care.
`;

const CONCEPTS_IN_REVIEW = String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False

<!-- cell: salient-concept id="k1" title="Motherhood" suggestion="<!-- cell: salient-concept id=\"k1\" --\>" -->

A mother's care.
`;

const CONCEPTS_REVIEWED = `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother's care.
`;

const LAST_STAGE_IN_REVIEW = String.raw`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: Review
proposed by the stage: k1
finished: False

<!-- cell: salient-concept id="k1" title="Motherhood" suggestion="<!-- cell: salient-concept id=\"k1\" --\>" -->

A mother's care.
`;

const CHOICES_REVIEWED = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: False
finished: False
`;

const LAST_STAGE_REVIEWED = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: True
finished: False
`;

const STAGE_STARTED = {
    ok: true,
    json: () => Promise.resolve({ id: "/stories/story.author" }),
};

const STAGE_RUNNING = {
    ok: true,
    json: () =>
        Promise.resolve({
            running: true,
            error: null,
            progress: 0,
            story: null,
        }),
};

const STAGE_DONE = {
    ok: true,
    json: () =>
        Promise.resolve({
            running: false,
            error: null,
            progress: 1,
            story: GENERATED_BY_THE_SERVER,
        }),
};

Vitest.beforeEach(() => {
    OpenStory.forgetWhatTheEditorDid();
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("StoryGenerationWorkflow — runs its stages", () => {
    Vitest.it.each([
        ["the first stage", NOTHING_GENERATED, "concepts"],
        ["the stage after the one reviewed", CONCEPTS_REVIEWED, "plots"],
    ])("sends %s to the server when it starts", (_, story, stage) => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(story);

        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        const [startedAt, started] = fetched.mock.calls[0];
        Vitest.expect(startedAt).toBe("http://127.0.0.1:8765/generate/story");
        Vitest.expect(JSON.parse(started.body)).toEqual({
            path: "/stories/story.author",
            story,
            stage,
        });
    });

    Vitest.it.each([
        ["suggestions are in review", CONCEPTS_IN_REVIEW],
        ["no stage is left", LAST_STAGE_REVIEWED],
    ])("sends nothing when it starts while %s", (_, story) => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(story);

        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        Vitest.expect(fetched).not.toHaveBeenCalled();
    });

    Vitest.it("adds what the stage generated as suggestions", async () => {
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValueOnce(STAGE_STARTED)
                .mockResolvedValueOnce(STAGE_DONE),
        );
        const session = OpenStory.openStory(NOTHING_GENERATED);

        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await vi.waitFor(() =>
            Vitest.expect(session.document.serialize()).toBe(
                CONCEPTS_IN_REVIEW,
            ),
        );
    });

    Vitest.it("waits until every suggestion is reviewed", async () => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            "c1",
            "accept",
        ).invoke(session);

        Vitest.expect(fetched).not.toHaveBeenCalled();
    });

    Vitest.it("runs the next stage once the review is finished", async () => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            "c1",
            "accept",
        ).invoke(session);
        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            "k1",
            "reject",
        ).invoke(session);

        Vitest.expect(fetched).toHaveBeenCalledTimes(1);
        const [, started] = fetched.mock.calls[0];
        Vitest.expect(JSON.parse(started.body)).toEqual({
            path: "/stories/story.author",
            story: `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False
`,
            stage: "plots",
        });
    });

    Vitest.it(
        "goes on to the next stage when one changed nothing",
        async () => {
            const fetched = vi
                .fn()
                .mockResolvedValueOnce(STAGE_STARTED)
                .mockResolvedValueOnce({
                    ok: true,
                    json: () =>
                        Promise.resolve({
                            running: false,
                            error: null,
                            progress: 1,
                            story: NOTHING_GENERATED,
                        }),
                })
                .mockReturnValue(new Promise(() => undefined));
            vi.stubGlobal("fetch", fetched);
            const session = OpenStory.openStory(NOTHING_GENERATED);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await vi.waitFor(() =>
                Vitest.expect(fetched).toHaveBeenCalledTimes(3),
            );
            const [, started] = fetched.mock.calls[2];
            Vitest.expect(JSON.parse(started.body).stage).toBe("plots");
        },
    );

    Vitest.it("tells the author when the stage fails", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockRejectedValue(new Error("connection refused")),
        );
        const session = OpenStory.openStory(NOTHING_GENERATED);

        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await vi.waitFor(() =>
            Vitest.expect(Vscode.shownMessages).toEqual([
                "Cannot generate the story — is the server running? (connection refused)",
            ]),
        );
    });

    Vitest.it("keeps what the author wrote while the stage ran", async () => {
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValueOnce(STAGE_STARTED)
                .mockResolvedValueOnce({
                    ok: true,
                    json: () =>
                        Promise.resolve({
                            running: false,
                            error: null,
                            progress: 1,
                            story: NOTHING_GENERATED,
                        }),
                })
                .mockReturnValue(new Promise(() => undefined)),
        );
        const session = OpenStory.openStory(NOTHING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She opened the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`),
        );

        await vi.waitFor(() =>
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

She opened the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`),
        );
    });

    Vitest.it("keeps watching an acceptance the author undoes", async () => {
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValueOnce(STAGE_STARTED)
                .mockResolvedValueOnce({
                    ok: true,
                    json: () =>
                        Promise.resolve({
                            running: false,
                            error: null,
                            progress: 1,
                            story: `${CONCEPTS_REVIEWED}
<!-- cell: salient-concept id="k2" title="Absence" -->

A father's chair.
`,
                        }),
                }),
        );
        const session = OpenStory.openStory(CONCEPTS_REVIEWED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(CONCEPTS_IN_REVIEW),
        );

        await vi.waitFor(() =>
            Vitest.expect(session.document.serialize()).toContain(
                `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: Review
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1, k2
finished: False`,
            ),
        );
    });

    Vitest.it(
        "rejects a cell two stages changed back to what the author wrote",
        async () => {
            vi.stubGlobal(
                "fetch",
                vi
                    .fn()
                    .mockResolvedValueOnce(STAGE_STARTED)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: () =>
                            Promise.resolve({
                                running: false,
                                error: null,
                                progress: 1,
                                story: `<!-- cell: markdown id="c1" -->

She saw the door twice.
`,
                            }),
                    })
                    .mockReturnValue(new Promise(() => undefined)),
            );
            const session = OpenStory.openStory(CONCEPTS_REVIEWED);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            session.modifyDocument(() =>
                Storydoc.Document.deserialize(CONCEPTS_IN_REVIEW),
            );
            await vi.waitFor(() =>
                Vitest.expect(session.document.serialize()).toContain(
                    "She saw the door twice.",
                ),
            );

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
                "c1",
                "reject",
            ).invoke(session);

            Vitest.expect(session.document.cells[0].serialize()).toBe(
                '<!-- cell: markdown id="c1" -->\n\nShe saw the door.',
            );
        },
    );

    Vitest.it("runs the same stage again once its result is undone", () => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(NOTHING_GENERATED),
        );

        Vitest.expect(fetched).toHaveBeenCalledTimes(1);
        const [, started] = fetched.mock.calls[0];
        Vitest.expect(JSON.parse(started.body).stage).toBe("concepts");
    });
});

Vitest.describe("StoryGenerationWorkflow — ends while a stage runs", () => {
    Vitest.it("cancels the stage once the document is closed", async () => {
        const fetched = vi
            .fn()
            .mockResolvedValueOnce(STAGE_STARTED)
            .mockResolvedValueOnce(STAGE_RUNNING)
            .mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve({}),
            })
            .mockResolvedValueOnce(STAGE_DONE);
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(NOTHING_GENERATED);
        const subscription = session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        subscription.dispose();

        await vi.waitFor(
            () => Vitest.expect(fetched).toHaveBeenCalledTimes(4),
            3000,
        );
        const [cancelledAt, cancelled] = fetched.mock.calls[2];
        Vitest.expect(cancelledAt).toBe("http://127.0.0.1:8765/jobs/cancel");
        Vitest.expect(JSON.parse(cancelled.body)).toEqual({
            path: "/stories/story.author",
        });
        Vitest.expect(session.document.serialize()).toBe(NOTHING_GENERATED);
    });

    Vitest.it("cancels the stage once the author quits", async () => {
        const fetched = vi
            .fn()
            .mockResolvedValueOnce(STAGE_STARTED)
            .mockResolvedValueOnce(STAGE_RUNNING)
            .mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve({}),
            })
            .mockResolvedValueOnce(STAGE_DONE);
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(NOTHING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.quit(session);

        await vi.waitFor(
            () => Vitest.expect(fetched).toHaveBeenCalledTimes(4),
            3000,
        );
        const [cancelledAt, cancelled] = fetched.mock.calls[2];
        Vitest.expect(cancelledAt).toBe("http://127.0.0.1:8765/jobs/cancel");
        Vitest.expect(JSON.parse(cancelled.body)).toEqual({
            path: "/stories/story.author",
        });
        Vitest.expect(session.document.serialize()).toBe(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );
    });

    Vitest.it(
        "cancels the stage once the progress cell is deleted",
        async () => {
            const fetched = vi
                .fn()
                .mockResolvedValueOnce(STAGE_STARTED)
                .mockResolvedValueOnce(STAGE_RUNNING)
                .mockResolvedValueOnce({
                    ok: true,
                    json: () => Promise.resolve({}),
                })
                .mockResolvedValueOnce(STAGE_DONE);
            vi.stubGlobal("fetch", fetched);
            const session = OpenStory.openStory(NOTHING_GENERATED);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(
                    '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
                ),
            );

            await vi.waitFor(
                () => Vitest.expect(fetched).toHaveBeenCalledTimes(4),
                3000,
            );
            const [cancelledAt, cancelled] = fetched.mock.calls[2];
            Vitest.expect(cancelledAt).toBe(
                "http://127.0.0.1:8765/jobs/cancel",
            );
            Vitest.expect(JSON.parse(cancelled.body)).toEqual({
                path: "/stories/story.author",
            });
            Vitest.expect(session.document.serialize()).toBe(
                '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
            );
        },
    );

    Vitest.it("does not cancel the stage of the next run", async () => {
        const fetched = vi
            .fn()
            .mockResolvedValueOnce(STAGE_STARTED)
            .mockResolvedValueOnce(STAGE_STARTED)
            .mockResolvedValueOnce(STAGE_RUNNING)
            .mockResolvedValueOnce(STAGE_RUNNING)
            .mockResolvedValue(STAGE_DONE);
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(NOTHING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.quit(session);
        session.modifyDocument(() =>
            Storydoc.Document.deserialize(NOTHING_GENERATED),
        );

        await vi.waitFor(
            () =>
                Vitest.expect(session.document.serialize()).toBe(
                    CONCEPTS_IN_REVIEW,
                ),
            3000,
        );
        Vitest.expect(fetched).not.toHaveBeenCalledWith(
            "http://127.0.0.1:8765/jobs/cancel",
            Vitest.expect.anything(),
        );
    });
});

Vitest.describe(
    "StoryGenerationWorkflow — when a stage gives no result",
    () => {
        Vitest.it("keeps the progress cell when the stage fails", async () => {
            vi.stubGlobal(
                "fetch",
                vi.fn().mockRejectedValue(new Error("connection refused")),
            );
            const session = OpenStory.openStory(CHOICES_REVIEWED);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await vi.waitFor(() =>
                Vitest.expect(Vscode.shownMessages).toHaveLength(1),
            );
            Vitest.expect(session.document.serialize()).toBe(CHOICES_REVIEWED);
        });

        Vitest.it(
            "runs the failed stage once the story is opened again",
            async () => {
                const fetched = vi
                    .fn()
                    .mockRejectedValueOnce(new Error("connection refused"))
                    .mockReturnValue(new Promise(() => undefined));
                vi.stubGlobal("fetch", fetched);
                const session = OpenStory.openStory(CHOICES_REVIEWED);
                session.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );
                await vi.waitFor(() =>
                    Vitest.expect(Vscode.shownMessages).toHaveLength(1),
                );
                const storyLeft = session.document.serialize();
                session.dispose();

                const sessionOpenedAgain = OpenStory.openStory(storyLeft);
                sessionOpenedAgain.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );

                Vitest.expect(fetched).toHaveBeenCalledTimes(2);
                const [, started] = fetched.mock.calls[1];
                Vitest.expect(JSON.parse(started.body).stage).toBe("validity");
            },
        );

        Vitest.it(
            "deletes the progress cell when the stage is cancelled in the jobs panel",
            async () => {
                vi.stubGlobal(
                    "fetch",
                    vi
                        .fn()
                        .mockResolvedValueOnce(STAGE_STARTED)
                        .mockResolvedValueOnce({
                            ok: true,
                            json: () =>
                                Promise.resolve({
                                    running: false,
                                    error: null,
                                    progress: 1,
                                    story: null,
                                }),
                        }),
                );
                const session = OpenStory.openStory(NOTHING_GENERATED);

                session.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );

                await vi.waitFor(() =>
                    Vitest.expect(session.document.serialize()).toBe(
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
                    ),
                );
                Vitest.expect(Vscode.shownMessages).toEqual([]);
            },
        );

        Vitest.it(
            "runs the cancelled stage again once the author undoes that",
            async () => {
                const fetched = vi
                    .fn()
                    .mockResolvedValueOnce(STAGE_STARTED)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: () =>
                            Promise.resolve({
                                running: false,
                                error: null,
                                progress: 1,
                                story: null,
                            }),
                    })
                    .mockReturnValue(new Promise(() => undefined));
                vi.stubGlobal("fetch", fetched);
                const session = OpenStory.openStory(CHOICES_REVIEWED);
                session.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );
                await vi.waitFor(() =>
                    Vitest.expect(session.document.serialize()).toBe(
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
                    ),
                );

                session.modifyDocument(() =>
                    Storydoc.Document.deserialize(CHOICES_REVIEWED),
                );

                Vitest.expect(fetched).toHaveBeenCalledTimes(3);
                const [, started] = fetched.mock.calls[2];
                Vitest.expect(JSON.parse(started.body).stage).toBe("validity");
            },
        );

        Vitest.it(
            "keeps the progress cell of the next run when the one quit fails later",
            async () => {
                vi.stubGlobal(
                    "fetch",
                    vi
                        .fn()
                        .mockReturnValueOnce(
                            new Promise((_, reject) =>
                                setTimeout(
                                    () =>
                                        reject(new Error("connection refused")),
                                    50,
                                ),
                            ),
                        )
                        .mockReturnValue(new Promise(() => undefined)),
                );
                const session = OpenStory.openStory(NOTHING_GENERATED);
                session.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );
                const workflow = session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                );
                workflow?.quit(session);

                session.modifyDocument(() =>
                    Storydoc.Document.deserialize(NOTHING_GENERATED),
                );
                await vi.waitFor(() =>
                    Vitest.expect(Vscode.shownMessages).toHaveLength(1),
                );

                Vitest.expect(session.document.serialize()).toBe(
                    NOTHING_GENERATED,
                );
            },
        );
    },
);

Vitest.describe("StoryGenerationWorkflow — watches the review", () => {
    Vitest.it("deletes a cell it added once it is rejected", async () => {
        const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            "k1",
            "reject",
        ).invoke(session);

        Vitest.expect(session.document.serialize())
            .toBe(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False
`);
    });

    Vitest.it.each([
        ["a cell it changed, once rejected", "c1", "reject"],
        ["a cell it added, once accepted", "k1", "accept"],
    ])("keeps %s", async (_, cellId, verdict) => {
        const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            cellId,
            verdict,
        ).invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["c1", "g1", "k1"]);
    });

    Vitest.it("keeps a rejected cell it did not add", async () => {
        const session =
            OpenStory.openStory(String.raw`<!-- cell: note id="n1" suggestion="<!-- cell: note id=\"n1\" --\>" -->

Ask about the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False
`);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
            "n1",
            "reject",
        ).invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["n1", "g1"]);
    });

    Vitest.it("keeps an accepted cell the author empties later", async () => {
        const session = OpenStory.openStory(CONCEPTS_REVIEWED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: c1, k1
finished: False

<!-- cell: salient-concept id="k1" -->
`),
        );
        await Promise.resolve();

        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["c1", "g1", "k1"]);
    });

    Vitest.it("lets the author undo the deletion of a cell", async () => {
        const rejectedBeforeItsDeletion = `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: k1
finished: False

<!-- cell: salient-concept id="k1" -->
`;
        const session =
            OpenStory.openStory(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: k1
finished: False
`);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(rejectedBeforeItsDeletion),
        );
        await Promise.resolve();

        Vitest.expect(session.document.serialize()).toBe(
            rejectedBeforeItsDeletion,
        );
    });

    Vitest.it(
        "lets the other listeners see a rejection before the deletion",
        async () => {
            const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const cellsAtEveryChange: string[][] = [];
            session.subscribeToDiffs({
                onAttached: () => undefined,
                onDiff: (changedSession) => {
                    cellsAtEveryChange.push(
                        changedSession.document.cells.map(
                            (cell) => cell.uniqueId,
                        ),
                    );
                },
                onDetached: () => undefined,
            });

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
                "k1",
                "reject",
            ).invoke(session);

            Vitest.expect(cellsAtEveryChange).toEqual([
                ["c1", "g1", "k1"],
                ["c1", "g1"],
            ]);
        },
    );
});

Vitest.describe("StoryGenerationWorkflow — after the last stage", () => {
    Vitest.it.each([
        ["accepted", "accept", ["c1", "k1"]],
        ["rejected", "reject", ["c1"]],
    ])(
        "deletes the progress cell once the last suggestion is %s",
        async (_, verdict, cellsLeft) => {
            const fetched = vi
                .fn()
                .mockReturnValue(new Promise(() => undefined));
            vi.stubGlobal("fetch", fetched);
            const session = OpenStory.openStory(LAST_STAGE_IN_REVIEW);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand(
                "k1",
                verdict,
            ).invoke(session);

            Vitest.expect(
                session.document.cells.map((cell) => cell.uniqueId),
            ).toEqual(cellsLeft);
            Vitest.expect(fetched).not.toHaveBeenCalled();
        },
    );

    Vitest.it(
        "deletes the progress cell when the stage changed nothing",
        async () => {
            vi.stubGlobal(
                "fetch",
                vi
                    .fn()
                    .mockResolvedValueOnce(STAGE_STARTED)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: () =>
                            Promise.resolve({
                                running: false,
                                error: null,
                                progress: 1,
                                story: CHOICES_REVIEWED,
                            }),
                    }),
            );
            const session = OpenStory.openStory(CHOICES_REVIEWED);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await vi.waitFor(() =>
                Vitest.expect(
                    session.document.cells.map((cell) => cell.uniqueId),
                ).toEqual(["c1"]),
            );
        },
    );

    Vitest.it(
        "lets the author undo the deletion of the progress cell",
        async () => {
            const session = OpenStory.openStory(
                '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
            );
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(LAST_STAGE_REVIEWED),
            );
            await Promise.resolve();

            Vitest.expect(session.document.serialize()).toBe(
                LAST_STAGE_REVIEWED,
            );
        },
    );
});

Vitest.describe("StoryGenerationWorkflow.quit", () => {
    Vitest.it(
        "takes back the suggestions in review and deletes the progress cell",
        () => {
            const session = OpenStory.openStory(CONCEPTS_IN_REVIEW);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflow = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );

            workflow?.quit(session);

            Vitest.expect(session.document.serialize()).toBe(
                '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
            );
        },
    );

    Vitest.it.each([
        ["after the first stage", CONCEPTS_IN_REVIEW],
        ["after the last stage", LAST_STAGE_IN_REVIEW],
    ])("changes the document once %s", async (_, story) => {
        const session = OpenStory.openStory(story);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        const onDiff = vi.fn();
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDiff,
            onDetached: () => undefined,
        });

        workflow?.quit(session);
        await Promise.resolve();

        Vitest.expect(onDiff).toHaveBeenCalledTimes(1);
    });
});
