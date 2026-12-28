import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as FoldCell from "../../../extension/vscode_runtime/runtime_commands/fold_cell";

Vitest.describe("FoldCellCommand — folds a cell", () => {
    Vitest.it(
        "folds the cell it is given, and unfolds it when that is what it was registered to do",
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
            new FoldCell.FoldCellCommand("c2", true).invoke(session);
            Vitest.expect(session.document.cells[1].getFolded()).toBe(true);

            new FoldCell.FoldCellCommand("c2", false).invoke(session);
            Vitest.expect(session.document.cells[1].getFolded()).toBe(false);
        },
    );

    Vitest.it(
        "leaves the document alone when there is no cell at that index",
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
            new FoldCell.FoldCellCommand("nowhere", true).invoke(session);
            Vitest.expect(session.document.text).not.toContain("folded");
        },
    );
});
