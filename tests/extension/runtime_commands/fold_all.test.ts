import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as FoldAll from "../../../extension/vscode_runtime/runtime_commands/fold_all";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";

Vitest.describe("FoldAllCommand — folds and unfolds the whole document", () => {
    Vitest.it("folds every cell away", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new FoldAll.FoldAllCommand(true).invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.getFolded()),
        ).toEqual([true, true, true]);
    });

    Vitest.it("unfolds every cell, the prose included", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" folded="true" -->

<!-- cell: markdown id="c2" folded="true" -->

She saw the door.
`,
        );

        new FoldAll.FoldAllCommand(false).invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.getFolded()),
        ).toEqual([false, false]);
    });

    Vitest.it("leaves the prose alone", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new FoldAll.FoldAllCommand(true).invoke(session);

        const cell = session.document.cellWithId(
            "c2",
        ) as MarkdownCell.MarkdownCell;
        Vitest.expect(cell.markdownText).toBe("She saw the door.");
    });

    Vitest.it("does nothing to a document with no cells at all", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            "",
        );

        new FoldAll.FoldAllCommand(true).invoke(session);

        Vitest.expect(session.document.cells).toEqual([]);
    });
});
