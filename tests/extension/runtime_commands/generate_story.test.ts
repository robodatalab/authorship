import * as Vitest from "vitest";
import { vi } from "vitest";

import * as GenerateStory from "../../../extension/vscode_runtime/runtime_commands/generate_story";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(() => {
    OpenStory.forgetWhatTheEditorDid();
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("GenerateStoryCommand — when no generation is running", () => {
    Vitest.it("adds a progress cell", () => {
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.serialize()).toMatch(
            /^<!-- cell: markdown id="c1" -->\n\nShe saw the door\.\n\n<!-- cell: GeneratedDocumentCheckpoint id="[^"]+" -->\n\nfinished: False\n$/,
        );
    });

    Vitest.it("gets the first stage running", () => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(fetched).toHaveBeenCalledTimes(1);
        const [startedAt, started] = fetched.mock.calls[0];
        Vitest.expect(startedAt).toBe("http://127.0.0.1:8765/generate/story");
        Vitest.expect(JSON.parse(started.body).stage).toBe("concepts");
    });
});

Vitest.describe("GenerateStoryCommand — while a generation is running", () => {
    Vitest.it("is refused while a stage is generated", () => {
        const fetched = vi.fn().mockReturnValue(new Promise(() => undefined));
        vi.stubGlobal("fetch", fetched);
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);
        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(fetched).toHaveBeenCalledTimes(1);
        Vitest.expect(session.document.cells).toHaveLength(2);
        Vitest.expect(Vscode.shownMessages).toEqual([
            "The story generation is already running. Review its suggestions or quit it before you generate again.",
        ]);
    });

    Vitest.it("is refused while suggestions are in review", () => {
        const session = OpenStory.openStory(
            String.raw`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: Review
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
proposed by the stage: k1
finished: False

<!-- cell: salient-concept id="k1" title="Motherhood" suggestion="<!-- cell: salient-concept id=\"k1\" --\>" -->

A mother's care.
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["g1", "k1"]);
        Vitest.expect(Vscode.shownMessages).toEqual([
            "The story generation is already running. Review its suggestions or quit it before you generate again.",
        ]);
    });

    Vitest.it("adds no second progress cell after a failed stage", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockRejectedValue(new Error("connection refused")),
        );
        const session = OpenStory.openStory(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: False
finished: False
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        await vi.waitFor(() =>
            Vitest.expect(Vscode.shownMessages).toHaveLength(1),
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.serialize()).toBe(
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: True
stage: mesh: True
stage: scenes: True
stage: choices: True
stage: validity: False
finished: False
`,
        );
    });
});
