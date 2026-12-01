import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AnswerTheStoryGeneration from "../../../extension/vscode_runtime/runtime_commands/answer_the_story_generation";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const THE_STORY_AWAITING_REVIEW = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
stage: concepts: Review
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe(
    "AnswerTheStoryGenerationCommand — answers what a stage asks",
    () => {
        Vitest.it(
            "accepting saves the story with the stage done, once no suggestion is left",
            async () => {
                vi.stubGlobal(
                    "fetch",
                    vi.fn().mockRejectedValue(new Error("connection refused")),
                );
                const session =
                    OpenStory.openStory(`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: Review
`);

                await AnswerTheStoryGeneration.AnswerTheStoryGenerationCommand.deserialize(
                    {
                        verdict: "accept",
                    },
                ).invoke(session);

                Vitest.expect(Vscode.files.get(OpenStory.STORY_FILE))
                    .toBe(`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
stage: concepts: False
stage: cast: False
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
`);
            },
        );

        Vitest.it(
            "rejecting runs the stage again on the story as it was before it",
            async () => {
                const fetched = vi
                    .fn()
                    .mockRejectedValue(new Error("connection refused"));
                vi.stubGlobal("fetch", fetched);
                const session = OpenStory.openStory(THE_STORY_AWAITING_REVIEW);

                await AnswerTheStoryGeneration.AnswerTheStoryGenerationCommand.deserialize(
                    {
                        verdict: "reject",
                    },
                ).invoke(session);

                const [, started] = fetched.mock.calls[0];
                Vitest.expect(JSON.parse(started.body)).toEqual({
                    path: OpenStory.STORY_FILE,
                    story: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
stage: concepts: False
stage: cast: False
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
`,
                    stage: "concepts",
                });
            },
        );
    },
);
