import * as Vitest from "vitest";
import { vi } from "vitest";

import * as GenerateStory from "../../../extension/vscode_runtime/runtime_commands/generate_story";
import * as OpenStory from "./open_story";

const THE_STORY = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concept titles: True
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe(
    "GenerateStoryCommand — generates the story with the author",
    () => {
        Vitest.it(
            "runs the first stage of the generation the story has not done",
            async () => {
                const fetched = vi
                    .fn()
                    .mockResolvedValueOnce({
                        ok: true,
                        json: () =>
                            Promise.resolve({ id: OpenStory.STORY_FILE }),
                    })
                    .mockRejectedValueOnce(new Error("connection refused"));
                vi.stubGlobal("fetch", fetched);
                const session = OpenStory.openStory(THE_STORY);

                await new GenerateStory.GenerateStoryCommand().invoke(session);

                const [startedAt, started] = fetched.mock.calls[0];
                Vitest.expect(startedAt).toContain("/generate/story");
                Vitest.expect(JSON.parse(started.body)).toEqual({
                    path: OpenStory.STORY_FILE,
                    story:
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n\n' +
                        '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nstage: concept titles: True\n',
                    stage: "concepts",
                });
            },
        );
    },
);
