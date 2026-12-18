import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as AuthorFileSessionManager from "../../../../extension/vscode_runtime/author_file_session_manager";
import * as StoryGenerationProgressCell from "../../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";
import * as WorkflowState from "../../../../extension/vscode_runtime/story_generation/state_machine/workflow_state";
import * as Vscode from "../../vscode";

Vitest.describe(
    "StoryGenerationWorkflow — StateMonitorJobResultsReview",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
            vi.useFakeTimers();
        });
        Vitest.afterEach(() => {
            vi.useRealTimers();
            vi.unstubAllGlobals();
        });

        Vitest.it("waits until every generated cell is reviewed", async () => {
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

            session.modifyDocument((document) => {
                document.cellWithId("k1")?.acceptSuggestion();
                return document;
            });
            await vi.runAllTimersAsync();

            const progressCell = session.document.cellWithId(
                "g1",
            ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
            Vitest.expect(progressCell.stages).toEqual([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "concepts",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .AwaitingReview,
                ),
            ]);
        });

        Vitest.it(
            "deletes a cell the stage added once it is rejected",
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
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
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
                        onDidReceiveMessage: () => ({
                            dispose: () => undefined,
                        }),
                    },
                    onDidDispose: () => ({ dispose: () => undefined }),
                    onDidChangeViewState: () => ({ dispose: () => undefined }),
                } as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("k1")?.rejectSuggestion();
                    return document;
                });
                await vi.runAllTimersAsync();

                Vitest.expect(
                    session.document.cellWithId("k1"),
                ).toBeUndefined();
            },
        );

        Vitest.it(
            "keeps a cell the stage added once the author empties and accepts it",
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
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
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
                        onDidReceiveMessage: () => ({
                            dispose: () => undefined,
                        }),
                    },
                    onDidDispose: () => ({ dispose: () => undefined }),
                    onDidChangeViewState: () => ({ dispose: () => undefined }),
                } as never);
                await vi.runAllTimersAsync();
                const textDeleted = Diff.CellTextChanged.fromTexts(
                    "k1",
                    "A door.",
                    "",
                );

                session.modifyDocument((document) => {
                    const documentWithoutTheText = textDeleted.apply(document);
                    return documentWithoutTheText;
                });
                session.modifyDocument((document) => {
                    document.cellWithId("k1")?.acceptSuggestion();
                    return document;
                });
                await vi.runAllTimersAsync();

                Vitest.expect(session.document.cellWithId("k1")).toEqual(
                    new MarkdownCell.MarkdownCell("", false, "k1"),
                );
            },
        );

        Vitest.it(
            "gives a changed cell its old text back once it is rejected",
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
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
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
                        onDidReceiveMessage: () => ({
                            dispose: () => undefined,
                        }),
                    },
                    onDidDispose: () => ({ dispose: () => undefined }),
                    onDidChangeViewState: () => ({ dispose: () => undefined }),
                } as never);
                await vi.runAllTimersAsync();

                session.modifyDocument((document) => {
                    document.cellWithId("c1")?.rejectSuggestion();
                    return document;
                });
                await vi.runAllTimersAsync();

                Vitest.expect(session.document.cellWithId("c1")).toEqual(
                    new MarkdownCell.MarkdownCell(
                        "She saw the door.",
                        false,
                        "c1",
                    ),
                );
            },
        );

        Vitest.it("keeps reviewing a cell the author edits", async () => {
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
            await vi.runAllTimersAsync();

            const progressCell = session.document.cellWithId(
                "g1",
            ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
            Vitest.expect(progressCell.stages).toEqual([
                new StoryGenerationProgressCell.StoryGenerationStage(
                    "concepts",
                    StoryGenerationProgressCell.StoryGenerationStageState
                        .AwaitingReview,
                ),
            ]);
        });

        Vitest.it(
            "lets the author delete the progress cell while its cells are under review",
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
                        {
                            extensionUri: Vscode.Uri.file("/extension"),
                        } as never,
                        Vscode.window.createOutputChannel(
                            "Authorship",
                        ) as never,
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
                        onDidReceiveMessage: () => ({
                            dispose: () => undefined,
                        }),
                    },
                    onDidDispose: () => ({ dispose: () => undefined }),
                    onDidChangeViewState: () => ({ dispose: () => undefined }),
                } as never);
                await vi.runAllTimersAsync();
                const documentWithoutTheProgressCell =
                    Storydoc.Document.deserialize(
                        String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.

<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.
`,
                    );

                session.modifyDocument(() => documentWithoutTheProgressCell);
                await vi.runAllTimersAsync();

                Vitest.expect(
                    session.document.cellWithId("k1")?.hasSuggestion(),
                ).toBe(true);
            },
        );
    },
);

Vitest.describe(
    "resuming the story generation corectly resumes from the stage and state where it was interrupted",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
            vi.useFakeTimers();
        });
        Vitest.afterEach(() => {
            vi.useRealTimers();
            vi.unstubAllGlobals();
        });

        Vitest.it(
            "marks the stage done once every cell is reviewed",
            async () => {
                const fetch = vi.fn(
                    (): Promise<Response> =>
                        new Promise<Response>(() => undefined),
                );
                vi.stubGlobal("fetch", fetch);
                Vscode.files.set(
                    "/stories/story.author",
                    String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
added by the stage: k1
changed by the stage: c1
finished: False

<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.
`,
                );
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
                        onDidReceiveMessage: () => ({
                            dispose: () => undefined,
                        }),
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
                Vitest.expect(
                    progressCell.activeStageId(WorkflowState.STAGES),
                ).toBe("plots");
            },
        );
    },
);
