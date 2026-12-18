import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSessionManager from "../../../extension/vscode_runtime/author_file_session_manager";
import * as QuitTheStoryGeneration from "../../../extension/vscode_runtime/runtime_commands/quit_the_story_generation";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const GENERATED_STORY = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`;

const GENERATED_BY_THE_SERVER = `<!-- cell: markdown id="c1" -->

She saw the red door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: False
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

Vitest.beforeEach(() => {
    OpenStory.forgetWhatTheEditorDid();
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe(
    "QuitTheStoryGenerationCommand — quits the story generation once the author confirms",
    () => {
        Vitest.it("stops the generation once the author confirms", async () => {
            Vscode.dialogs.answerToTheWarning = "Quit the Generation";
            const session = OpenStory.openStory(GENERATED_STORY);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await new QuitTheStoryGeneration.QuitTheStoryGenerationCommand().invoke(
                session,
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        });

        Vitest.it(
            "leaves the story alone when the author does not",
            async () => {
                Vscode.dialogs.answerToTheWarning = undefined;
                const session = OpenStory.openStory(GENERATED_STORY);
                session.subscribeToDocument(
                    new StoryGenerationInitializer.StoryGenerationInitializer(),
                );

                await new QuitTheStoryGeneration.QuitTheStoryGenerationCommand().invoke(
                    session,
                );

                const storyAsItWas =
                    Storydoc.Document.deserialize(GENERATED_STORY);
                Vitest.expect(session.document.cells).toEqual(
                    storyAsItWas.cells,
                );
            },
        );
    },
);

Vitest.describe(
    "QuitTheStoryGenerationCommand — when the job finishes before the author confirms",
    () => {
        Vitest.beforeEach(() => {
            vi.useFakeTimers();
        });
        Vitest.afterEach(() => {
            vi.useRealTimers();
            vi.restoreAllMocks();
        });

        Vitest.it(
            "runs no further stage once the author accepts the suggestions left in the story",
            async () => {
                const fetch = vi
                    .fn(() => new Promise<Response>(() => undefined))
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
                const authorConfirmsAfterTheJob = new Promise((confirm) => {
                    setTimeout(() => confirm("Quit the Generation"), 2000);
                });
                vi.spyOn(
                    vscode.window,
                    "showWarningMessage",
                ).mockReturnValueOnce(authorConfirmsAfterTheJob as never);
                Vscode.files.set(OpenStory.STORY_FILE, GENERATED_STORY);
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
                await vi.advanceTimersByTimeAsync(0);
                const commandQueue =
                    AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                        session,
                    );
                const quit =
                    new QuitTheStoryGeneration.QuitTheStoryGenerationCommand();

                void commandQueue?.send(quit);
                await vi.runAllTimersAsync();
                session.modifyDocument((document) => {
                    document.cellWithId("c1")?.acceptSuggestion();
                    return document;
                });
                await vi.runAllTimersAsync();

                Vitest.expect(fetch).not.toHaveBeenCalledWith(
                    "http://127.0.0.1:8765/generate/story",
                    Vitest.expect.objectContaining({
                        body: Vitest.expect.stringContaining('"stage":"plots"'),
                    }),
                );
            },
        );
    },
);
