import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileSessionManager from "../../../extension/vscode_runtime/author_file_session_manager";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as Vscode from "../vscode";
import * as OpenStory from "../runtime_commands/open_story";

const NOTHING_RUN = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`;

const GENERATED_BY_THE_SERVER = `<!-- cell: markdown id="c1" -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False

<!-- cell: markdown id="k1" -->

A door.
`;

const IN_REVIEW = String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: c1, k1
finished: False

<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.
`;

const LAST_STAGE_NOT_RUN = `<!-- cell: markdown id="c1" -->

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

const GENERATED_FOR_THE_LAST_STAGE = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: False
finished: False

<!-- cell: markdown id="k1" -->

A door.
`;

const ADDED_FIRST_BY_THE_SERVER = `<!-- cell: markdown id="k1" -->

A door.

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False
`;

const NOTHING_GENERATED_BY_THE_SERVER = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False
`;

const ADDED_FIRST_IN_REVIEW = String.raw`<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: k1
finished: False
`;

const PANEL = {
    webview: {
        options: {},
        html: "",
        cspSource: "vscode-resource:",
        asWebviewUri: (uri: unknown) => uri,
        postMessage: () => Promise.resolve(true),
        onDidReceiveMessage: () => ({ dispose: () => undefined }),
    },
    onDidDispose: () => ({ dispose: () => undefined }),
    onDidChangeViewState: () => ({ dispose: () => undefined }),
};

const NEVER_ANSWERED = (): Promise<Response> =>
    new Promise<Response>(() => undefined);

Vitest.beforeEach(() => {
    OpenStory.forgetWhatTheEditorDid();
    vi.useFakeTimers();
});
Vitest.afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

Vitest.describe("StoryGenerationWorkflow — StateRunJob", () => {
    Vitest.it(
        "sends the active stage's job once the workflow starts",
        async () => {
            const fetch = vi.fn(NEVER_ANSWERED);
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, PANEL as never);

            await vi.advanceTimersByTimeAsync(0);

            Vitest.expect(fetch.mock.calls).toEqual([
                [
                    "http://127.0.0.1:8765/generate/story",
                    {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: String.raw`{"path":"/stories/story.author","story":"<!-- cell: markdown id=\"c1\" -->\n\nShe saw the door.\n\n<!-- cell: GeneratedDocumentCheckpoint id=\"g1\" -->\n\nstage: concepts: False\nfinished: False\n","stage":"concepts"}`,
                        signal: undefined,
                    },
                ],
            ]);
        },
    );

    Vitest.it("hands the job's results over for review", async () => {
        const fetch = vi
            .fn(NEVER_ANSWERED)
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    progress: 1,
                    story: GENERATED_BY_THE_SERVER,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(OpenStory.STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);

        await vi.runAllTimersAsync();

        Vitest.expect(session.document.serialize()).toBe(IN_REVIEW);
    });

    Vitest.it("tells the author when the job fails", async () => {
        const fetch = vi
            .fn(NEVER_ANSWERED)
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: "The model is down.",
                    progress: 0,
                    story: null,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(OpenStory.STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);

        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(Vscode.shownMessages).toEqual([
            "Cannot generate the story — is the server running? (The model is down.)",
        ]);
    });

    Vitest.it("stops the workflow when the job fails", async () => {
        const fetch = vi
            .fn(NEVER_ANSWERED)
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: "The model is down.",
                    progress: 0,
                    story: null,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(OpenStory.STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);

        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(session.document.serialize())
            .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: True
`);
    });

    Vitest.it(
        "stops the workflow once the job is cancelled in the jobs panel",
        async () => {
            const fetch = vi
                .fn(NEVER_ANSWERED)
                .mockResolvedValueOnce(Response.json({ id: "job1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        progress: 0,
                        story: null,
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, PANEL as never);

            await vi.advanceTimersByTimeAsync(400);

            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: True
`);
        },
    );

    Vitest.it("cancels its job once the workflow stops", async () => {
        const fetch = vi
            .fn(NEVER_ANSWERED)
            .mockResolvedValueOnce(Response.json({ id: "job1" }));
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(OpenStory.STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);
        await vi.advanceTimersByTimeAsync(0);
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);
        await vi.advanceTimersByTimeAsync(0);

        Vitest.expect(fetch.mock.calls[1]).toEqual([
            "http://127.0.0.1:8765/jobs/cancel",
            {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: `{"path":"/stories/story.author","id":"job1"}`,
                signal: undefined,
            },
        ]);
    });

    Vitest.it("drops the job's results once the workflow stops", async () => {
        const fetch = vi
            .fn(NEVER_ANSWERED)
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(Response.json({ cancelling: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    progress: 1,
                    story: GENERATED_BY_THE_SERVER,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file(OpenStory.STORY_FILE) as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, PANEL as never);
        await vi.advanceTimersByTimeAsync(0);
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);
        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(session.document.serialize())
            .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: True
`);
    });
});

Vitest.describe(
    "StoryGenerationWorkflow — StateMonitorJobResultsReview",
    () => {
        Vitest.it("waits until every generated cell is reviewed", async () => {
            const fetch = vi
                .fn(NEVER_ANSWERED)
                .mockResolvedValueOnce(Response.json({ id: "job1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        progress: 1,
                        story: GENERATED_BY_THE_SERVER,
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, PANEL as never);
            await vi.runAllTimersAsync();

            session.modifyDocument((document) => {
                document.cellWithId("k1")?.acceptSuggestion();
                return document;
            });
            await vi.advanceTimersByTimeAsync(0);

            Vitest.expect(session.document.serialize())
                .toBe(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: c1
finished: False

<!-- cell: markdown id="k1" -->

A door.
`);
        });

        Vitest.it(
            "deletes a cell the stage added once it is rejected",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: GENERATED_BY_THE_SERVER,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("k1")?.rejectSuggestion();
                    return document;
                });
                await vi.advanceTimersByTimeAsync(0);

                Vitest.expect(session.document.serialize())
                    .toBe(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: c1
finished: False
`);
            },
        );

        Vitest.it(
            "gives a changed cell its old text back once it is rejected",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: GENERATED_BY_THE_SERVER,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("c1")?.rejectSuggestion();
                    return document;
                });
                await vi.advanceTimersByTimeAsync(0);

                Vitest.expect(session.document.serialize())
                    .toBe(String.raw`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
proposed by the stage: k1
finished: False

<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.
`);
            },
        );

        Vitest.it(
            "marks the stage done once every cell is reviewed",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: GENERATED_BY_THE_SERVER,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("c1")?.acceptSuggestion();
                    document.cellWithId("k1")?.acceptSuggestion();
                    return document;
                });
                await vi.advanceTimersByTimeAsync(0);

                Vitest.expect(session.document.serialize())
                    .toBe(`<!-- cell: markdown id="c1" -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
finished: False

<!-- cell: markdown id="k1" -->

A door.
`);
            },
        );

        Vitest.it(
            "runs the next stage once every cell is reviewed",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: GENERATED_BY_THE_SERVER,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("c1")?.acceptSuggestion();
                    document.cellWithId("k1")?.acceptSuggestion();
                    return document;
                });
                await vi.advanceTimersByTimeAsync(0);

                Vitest.expect(fetch.mock.calls).toContainEqual([
                    "http://127.0.0.1:8765/generate/story",
                    {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: String.raw`{"path":"/stories/story.author","story":"<!-- cell: markdown id=\"c1\" -->\n\nShe saw the red door.\n\n<!-- cell: GeneratedDocumentCheckpoint id=\"g1\" -->\n\nstage: concepts: True\nstage: plots: False\nfinished: False\n\n<!-- cell: markdown id=\"k1\" -->\n\nA door.\n","stage":"plots"}`,
                        signal: undefined,
                    },
                ]);
            },
        );

        Vitest.it(
            "runs the next stage when the job generated nothing",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: NOTHING_GENERATED_BY_THE_SERVER,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);

                await vi.runAllTimersAsync();

                Vitest.expect(fetch.mock.calls).toContainEqual([
                    "http://127.0.0.1:8765/generate/story",
                    {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: String.raw`{"path":"/stories/story.author","story":"<!-- cell: markdown id=\"c1\" -->\n\nShe saw the door.\n\n<!-- cell: GeneratedDocumentCheckpoint id=\"g1\" -->\n\nstage: concepts: True\nstage: plots: False\nfinished: False\n","stage":"plots"}`,
                        signal: undefined,
                    },
                ]);
            },
        );

        Vitest.it(
            "stops the workflow once the last stage is reviewed",
            async () => {
                const fetch = vi
                    .fn(NEVER_ANSWERED)
                    .mockResolvedValueOnce(Response.json({ id: "job1" }))
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            story: GENERATED_FOR_THE_LAST_STAGE,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(OpenStory.STORY_FILE, LAST_STAGE_NOT_RUN);
                const sessionManager =
                    new AuthorFileSessionManager.AuthorFileSessionManager(
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
                    );
                const session = await sessionManager.openCustomDocument(
                    Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                    {} as never,
                );
                sessionManager.resolveCustomEditor(session, PANEL as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("k1")?.acceptSuggestion();
                    return document;
                });
                await vi.advanceTimersByTimeAsync(0);

                Vitest.expect(session.document.serialize())
                    .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: True
finished: True

<!-- cell: markdown id="k1" -->

A door.
`);
            },
        );

        Vitest.it("suggests an added cell where the job put it", async () => {
            const fetch = vi
                .fn(NEVER_ANSWERED)
                .mockResolvedValueOnce(Response.json({ id: "job1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        progress: 1,
                        story: ADDED_FIRST_BY_THE_SERVER,
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(OpenStory.STORY_FILE, NOTHING_RUN);
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file(OpenStory.STORY_FILE) as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, PANEL as never);

            await vi.runAllTimersAsync();

            Vitest.expect(session.document.serialize()).toBe(
                ADDED_FIRST_IN_REVIEW,
            );
        });
    },
);
