import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as GenerateStory from "../../../extension/vscode_runtime/runtime_commands/generate_story";
import * as StoryGenerationProgressCell from "../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";
import * as Vscode from "../vscode";

Vitest.describe("GenerateStoryCommand — when no generation is running", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
    });

    Vitest.it("adds a progress cell after a finished one", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True
`,
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.cells).toHaveLength(2);
        Vitest.expect(session.document.cells[1]).toBeInstanceOf(
            StoryGenerationProgressCell.StoryGenerationProgressCell,
        );
    });

    Vitest.it("adds a progress cell", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        new GenerateStory.GenerateStoryCommand().invoke(session);

        Vitest.expect(session.document.cells).toHaveLength(2);
        Vitest.expect(session.document.cells[1]).toBeInstanceOf(
            StoryGenerationProgressCell.StoryGenerationProgressCell,
        );
    });
});

Vitest.describe("GenerateStoryCommand — while a generation is running", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
    });

    Vitest.it("is refused once it added a progress cell", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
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
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
            );

            new GenerateStory.GenerateStoryCommand().invoke(session);

            Vitest.expect(session.document.cells).toHaveLength(1);
            Vitest.expect(Vscode.shownMessages).toEqual([
                "The story generation is already running. Review its suggestions or quit it before you generate again.",
            ]);
        },
    );
});
