import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CellRemoved from "authordoc/diff/changes/cell_removed";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as Vscode from "../vscode";

Vitest.describe("applying a diff", () => {
    Vitest.it("changes a cell of a document without suggestions", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.fromTexts(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        );
    });

    Vitest.it("changes a cell of a document with suggestions", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.fromTexts(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last, slowly.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    Vitest.it("deleting a cell without a suggestion", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            new CellRemoved.CellRemoved(
                0,
                new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    Vitest.it("deleting a cell with a suggestion", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            new CellRemoved.CellRemoved(
                0,
                new MarkdownCell.MarkdownCell(
                    "She saw the door at last.",
                    false,
                    "c1",
                ),
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});
