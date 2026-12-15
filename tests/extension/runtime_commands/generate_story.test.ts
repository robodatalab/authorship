import * as Vitest from "vitest";

import * as GenerateStory from "../../../extension/vscode_runtime/runtime_commands/generate_story";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(() => {
    OpenStory.forgetWhatTheEditorDid();
});

Vitest.describe("GenerateStoryCommand — when no generation is running", () => {
    Vitest.it("adds a progress cell after a finished one", () => {
        const session = OpenStory.openStory(
            '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nfinished: True\n',
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.serialize()).toMatch(
            /^<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nfinished: True\n\n<!-- cell: GeneratedDocumentCheckpoint id="[^"]+" -->\n\nfinished: False\n$/,
        );
    });

    Vitest.it("adds a progress cell", () => {
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.serialize()).toMatch(
            /^<!-- cell: markdown id="c1" -->\n\nShe saw the door\.\n\n<!-- cell: GeneratedDocumentCheckpoint id="[^"]+" -->\n\nfinished: False\n$/,
        );
    });
});

Vitest.describe("GenerateStoryCommand — while a generation is running", () => {
    Vitest.it("is refused once it added a progress cell", () => {
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);
        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.cells).toHaveLength(2);
        Vitest.expect(Vscode.shownMessages).toEqual([
            "The story generation is already running. Review its suggestions or quit it before you generate again.",
        ]);
    });

    Vitest.it(
        "is refused while the story has an unfinished progress cell",
        () => {
            const session = OpenStory.openStory(
                '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nfinished: False\n',
            );

            new GenerateStory.GenerateStoryCommand().invoke(session);

            Vitest.expect(session.document.serialize()).toBe(
                '<!-- cell: GeneratedDocumentCheckpoint id="g1" -->\n\nfinished: False\n',
            );
            Vitest.expect(Vscode.shownMessages).toEqual([
                "The story generation is already running. Review its suggestions or quit it before you generate again.",
            ]);
        },
    );
});
