import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";

import * as ImportMarkdown from "../../../extension/vscode_runtime/runtime_commands/import_markdown";
import type * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

function theStoryOpenInTheEditor(): AuthorFileSession.AuthorFileSession {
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
                const writtenStory = Storydoc.Document.deserialize(written);
                const [titlePage, chapter, prose] = writtenStory.cells as [
                    TitlePageCell.TitlePageCell,
                    ChapterCell.ChapterCell,
                    MarkdownCell.MarkdownCell,
                ];
                Vitest.expect([
                    writtenStory.cells.length,
                    titlePage,
                    titlePage.title,
                    chapter,
                    chapter.title,
                    prose,
                    prose.markdownText,
                ]).toEqual([
                    3,
                    Vitest.expect.any(TitlePageCell.TitlePageCell),
                    "Veriona",
                    Vitest.expect.any(ChapterCell.ChapterCell),
                    "One",
                    Vitest.expect.any(MarkdownCell.MarkdownCell),
                    "She saw the door.",
                ]);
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
