import * as Vitest from "vitest";
import { vi } from "vitest";

import * as QuitTheStoryGeneration from "../../../extension/vscode_runtime/runtime_commands/quit_the_story_generation";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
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
        Vitest.it.each([
            [
                "stops the generation once the author confirms",
                "Quit the Generation",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True
`,
            ],
            [
                "leaves the story alone when the author does not",
                undefined,
                GENERATED_STORY,
            ],
        ])("%s", async (_, answer, story) => {
            Vscode.dialogs.answerToTheWarning = answer;
            const session = OpenStory.openStory(GENERATED_STORY);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            await new QuitTheStoryGeneration.QuitTheStoryGenerationCommand().invoke(
                session,
            );

            Vitest.expect(session.document.serialize()).toBe(story);
        });
    },
);
