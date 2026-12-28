import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";

import * as ImportMarkdown from "../../../extension/vscode_runtime/runtime_commands/import_markdown";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as Vscode from "../vscode";

Vitest.describe(
    "ImportMarkdownCommand — imports markdown into the document",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
            Vscode.dialogs.filesTheAuthorChose = [];
            Vscode.dialogs.answerToTheWarning = undefined;
        });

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
                    AuthorFileSession.AuthorFileSession.fromText(
                        vscode.Uri.file("/stories/story.author"),
                        `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
                    ),
                );

                const written = Vscode.files.get("/stories/story.author") ?? "";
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
                    AuthorFileSession.AuthorFileSession.fromText(
                        vscode.Uri.file("/stories/story.author"),
                        `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
                    ),
                );

                Vitest.expect(Vscode.files.has("/stories/story.author")).toBe(
                    false,
                );
            },
        );
    },
);
