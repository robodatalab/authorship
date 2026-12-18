import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileSessionManager from "../../../../extension/vscode_runtime/author_file_session_manager";
import * as StoryGenerationWorkflow from "../../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as Vscode from "../../vscode";

Vitest.describe("StoryGenerationWorkflow — StateRunJob", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
        Vscode.shownMessages.length = 0;
        vi.useFakeTimers();
    });
    Vitest.afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    Vitest.it(
        "sends the active stage's job once the workflow starts",
        async () => {
            const fetch = vi.fn(
                (): Promise<Response> => new Promise<Response>(() => undefined),
            );
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(
                "/stories/story.author",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
            );
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file("/stories/story.author") as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, {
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
            } as never);

            await vi.advanceTimersByTimeAsync(0);

            Vitest.expect(fetch).toHaveBeenCalledWith(
                "http://127.0.0.1:8765/generate/story",
                Vitest.expect.objectContaining({
                    body: Vitest.expect.stringContaining('"stage":"concepts"'),
                }),
            );
        },
    );

    Vitest.it("hands the job's results over for review", async () => {
        const fetch = vi
            .fn((): Promise<Response> => new Promise<Response>(() => undefined))
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    progress: 1,
                    story: `<!-- cell: markdown id="c1" -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False

<!-- cell: markdown id="k1" -->

A door.
`,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(
            "/stories/story.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/story.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);

        await vi.runAllTimersAsync();

        Vitest.expect(session.document.cellWithId("c1")?.hasSuggestion()).toBe(
            true,
        );
        Vitest.expect(session.document.cellWithId("k1")?.hasSuggestion()).toBe(
            true,
        );
    });

    Vitest.it("tells the author when the job fails", async () => {
        const fetch = vi
            .fn((): Promise<Response> => new Promise<Response>(() => undefined))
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
        Vscode.files.set(
            "/stories/story.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/story.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);

        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(Vscode.shownMessages).toEqual([
            "Cannot generate the story — is the server running? (The model is down.)",
        ]);
    });

    Vitest.it("stops the workflow when the job fails", async () => {
        const fetch = vi
            .fn((): Promise<Response> => new Promise<Response>(() => undefined))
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
        Vscode.files.set(
            "/stories/story.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/story.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);

        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(
            session.getManager(StoryGenerationWorkflow.StoryGenerationWorkflow),
        ).toBeNull();
    });

    Vitest.it(
        "stops the workflow once the job is cancelled in the jobs panel",
        async () => {
            const fetch = vi
                .fn(
                    (): Promise<Response> =>
                        new Promise<Response>(() => undefined),
                )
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
            Vscode.files.set(
                "/stories/story.author",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
            );
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    { extensionUri: Vscode.Uri.file("/extension") } as never,
                    Vscode.window.createOutputChannel("Authorship") as never,
                );
            const session = await sessionManager.openCustomDocument(
                Vscode.Uri.file("/stories/story.author") as never,
                {} as never,
            );
            sessionManager.resolveCustomEditor(session, {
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
            } as never);

            await vi.advanceTimersByTimeAsync(400);

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        },
    );

    Vitest.it("cancels its job once the workflow stops", async () => {
        const fetch = vi
            .fn((): Promise<Response> => new Promise<Response>(() => undefined))
            .mockResolvedValueOnce(Response.json({ id: "job1" }));
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(
            "/stories/story.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/story.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);
        await vi.advanceTimersByTimeAsync(0);
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);
        await vi.advanceTimersByTimeAsync(0);

        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:8765/jobs/cancel",
            Vitest.expect.objectContaining({
                body: '{"path":"/stories/story.author","id":"job1"}',
            }),
        );
    });

    Vitest.it("drops the job's results once the workflow stops", async () => {
        const fetch = vi
            .fn((): Promise<Response> => new Promise<Response>(() => undefined))
            .mockResolvedValueOnce(Response.json({ id: "job1" }))
            .mockResolvedValueOnce(Response.json({ cancelling: "job1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    progress: 1,
                    story: `<!-- cell: markdown id="c1" -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False

<!-- cell: markdown id="k1" -->

A door.
`,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        Vscode.files.set(
            "/stories/story.author",
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        const sessionManager =
            new AuthorFileSessionManager.AuthorFileSessionManager(
                { extensionUri: Vscode.Uri.file("/extension") } as never,
                Vscode.window.createOutputChannel("Authorship") as never,
            );
        const session = await sessionManager.openCustomDocument(
            Vscode.Uri.file("/stories/story.author") as never,
            {} as never,
        );
        sessionManager.resolveCustomEditor(session, {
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
        } as never);
        await vi.advanceTimersByTimeAsync(0);
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);
        await vi.advanceTimersByTimeAsync(400);

        Vitest.expect(session.document.cellWithId("k1")).toBeUndefined();
    });
});
