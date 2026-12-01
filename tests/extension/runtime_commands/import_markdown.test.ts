import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as ImportMarkdown from "../../../extension/vscode_runtime/runtime_commands/import_markdown";
import type * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

function theStoryOpenInTheEditor(): AuthorFileEditorSession.AuthorFileEditorSession {
    return OpenStory.storyOfThreeCells();
}

Vitest.describe(
    "ImportMarkdownCommand — imports markdown into the document",
    () => {
        Vitest.it(
            "writes the chosen manuscript over the document, as cells",
            async () => {
                const manuscript = vscode.Uri.file("/stories/manuscript.md");
                Vscode.files.set(
                    manuscript.toString(),
                    "# Veriona\n\n### One\n\nShe saw the door.\n",
                );
                Vscode.dialogs.filesTheAuthorChose = [manuscript];
                Vscode.dialogs.answerToTheWarning = "Replace";

                await new ImportMarkdown.ImportMarkdownCommand().invoke(
                    theStoryOpenInTheEditor(),
                );

                const written = Vscode.files.get(OpenStory.STORY_FILE) ?? "";
                Vitest.expect(written).toMatch(
                    /<!-- cell: title-page id="[^"]+" title="Veriona" -->/,
                );
                Vitest.expect(written).toMatch(
                    /<!-- cell: chapter id="[^"]+" title="One" -->/,
                );
                Vitest.expect(written).toContain("She saw the door.");
            },
        );

        Vitest.it(
            "leaves the document alone when the author does not confirm",
            async () => {
                const manuscript = vscode.Uri.file("/stories/manuscript.md");
                Vscode.files.set(manuscript.toString(), "# Veriona\n");
                Vscode.dialogs.filesTheAuthorChose = [manuscript];

                await new ImportMarkdown.ImportMarkdownCommand().invoke(
                    theStoryOpenInTheEditor(),
                );

                Vitest.expect(Vscode.files.has(OpenStory.STORY_FILE)).toBe(
                    false,
                );
            },
        );
    },
);
