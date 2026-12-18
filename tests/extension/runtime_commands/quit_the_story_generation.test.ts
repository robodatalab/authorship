import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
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
