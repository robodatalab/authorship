import * as Vitest from "vitest";
import { vi } from "vitest";

import * as QuitTheStoryGeneration from "../../../extension/vscode_runtime/runtime_commands/quit_the_story_generation";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const LEFT_OFF_AT_THE_CONCEPTS = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
stage: concepts: False
`;

Vitest.afterEach(() => {
    Vscode.dialogs.answerToTheWarning = undefined;
    vi.unstubAllGlobals();
});

Vitest.describe("QuitTheStoryGenerationCommand — quits the story generation once the author confirms", () => {
    Vitest.it.each([
        [
            "removes the record of the stages once the author confirms",
            "Quit the Generation",
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        ],
        [
            "leaves the story alone when the author does not",
            undefined,
            LEFT_OFF_AT_THE_CONCEPTS,
        ],
    ])("%s", async (_, answer, expected) => {
        Vscode.files.set(OpenStory.STORY_FILE, LEFT_OFF_AT_THE_CONCEPTS);
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValue({
                    ok: true,
                    json: () => Promise.resolve({}),
                }),
        );
        Vscode.dialogs.answerToTheWarning = answer;
        const session = OpenStory.openStory(LEFT_OFF_AT_THE_CONCEPTS);

        await new QuitTheStoryGeneration.QuitTheStoryGenerationCommand().invoke(session);

        Vitest.expect(Vscode.files.get(OpenStory.STORY_FILE)).toBe(expected);
    });
});
