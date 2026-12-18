import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Diff from "authordoc/diff";
import * as AuthorFileSessionManager from "../../../../extension/vscode_runtime/author_file_session_manager";
import * as StoryGenerationProgressCell from "../../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as WorkflowState from "../../../../extension/vscode_runtime/story_generation/state_machine/workflow_state";
import * as Vscode from "../../vscode";

Vitest.describe("StoryGenerationWorkflow — StateStageDone", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
        vi.useFakeTimers();
    });
    Vitest.afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    Vitest.it("marks the stage done once every cell is reviewed", async () => {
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
                {
                    extensionUri: Vscode.Uri.file("/extension"),
                } as never,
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

        session.modifyDocument((document) => {
            document.cellWithId("c1")?.acceptSuggestion();
            document.cellWithId("k1")?.acceptSuggestion();
            return document;
        });
        await vi.runAllTimersAsync();

        const progressCell = session.document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
        Vitest.expect(progressCell.activeStageId(WorkflowState.STAGES)).toBe(
            "plots",
        );
    });

    Vitest.it("marks the stage done once every cell is rejected", async () => {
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

        session.modifyDocument((document) => {
            document.cellWithId("c1")?.rejectSuggestion();
            document.cellWithId("k1")?.rejectSuggestion();
            return document;
        });
        await vi.runAllTimersAsync();

        const progressCell = session.document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
        Vitest.expect(progressCell.activeStageId(WorkflowState.STAGES)).toBe(
            "plots",
        );
    });

    Vitest.it(
        "marks the stage done once every edited cell is accepted",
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
            const textEdited = Diff.CellTextChanged.fromTexts(
                "c1",
                "She saw the red door.",
                "She saw the big red door.",
            );

            session.modifyDocument((document) => {
                const documentWithTheEdit = textEdited.apply(document);
                return documentWithTheEdit;
            });
            session.modifyDocument((document) => {
                document.cellWithId("c1")?.acceptSuggestion();
                document.cellWithId("k1")?.acceptSuggestion();
                return document;
            });
            await vi.runAllTimersAsync();

            const progressCell = session.document.cellWithId(
                "g1",
            ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
            Vitest.expect(
                progressCell.activeStageId(WorkflowState.STAGES),
            ).toBe("plots");
        },
    );

    Vitest.it("runs the next stage once every cell is reviewed", async () => {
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
                {
                    extensionUri: Vscode.Uri.file("/extension"),
                } as never,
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

        session.modifyDocument((document) => {
            document.cellWithId("c1")?.acceptSuggestion();
            document.cellWithId("k1")?.acceptSuggestion();
            return document;
        });
        await vi.runAllTimersAsync();

        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:8765/generate/story",
            Vitest.expect.objectContaining({
                body: Vitest.expect.stringContaining('"stage":"plots"'),
            }),
        );
    });

    Vitest.it(
        "runs the next stage when the job generated nothing",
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
                        progress: 1,
                        story: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
finished: False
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
                    {
                        extensionUri: Vscode.Uri.file("/extension"),
                    } as never,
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

            Vitest.expect(fetch).toHaveBeenCalledWith(
                "http://127.0.0.1:8765/generate/story",
                Vitest.expect.objectContaining({
                    body: Vitest.expect.stringContaining('"stage":"plots"'),
                }),
            );
        },
    );

    Vitest.it(
        "stops the workflow once the last stage is reviewed",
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
                        progress: 1,
                        story: `<!-- cell: markdown id="c1" -->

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
`,
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            Vscode.files.set(
                "/stories/story.author",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: False
finished: False
`,
            );
            const sessionManager =
                new AuthorFileSessionManager.AuthorFileSessionManager(
                    {
                        extensionUri: Vscode.Uri.file("/extension"),
                    } as never,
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

            session.modifyDocument((document) => {
                document.cellWithId("k1")?.acceptSuggestion();
                return document;
            });
            await vi.runAllTimersAsync();

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        },
    );
});
