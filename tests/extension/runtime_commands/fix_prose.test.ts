import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as FixProse from "../../../extension/vscode_runtime/runtime_commands/fix_prose";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";

Vitest.describe("FixProseCommand — fixes one prose error", () => {
    Vitest.it(
        "writes the correct version over the words the error covers",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            new FixProse.FixProseCommand("c2", 4, 7, "opened").invoke(session);
            const cell = session.document.cells[1] as MarkdownCell.MarkdownCell;
            Vitest.expect(cell.markdownText).toBe("She opened the door.");
        },
    );

    Vitest.it(
        "leaves the prose alone when the error carries no correction",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            new FixProse.FixProseCommand("c2", 4, 7, "").invoke(session);
            const cell = session.document.cells[1] as MarkdownCell.MarkdownCell;
            Vitest.expect(cell.markdownText).toBe("She saw the door.");
        },
    );
});
