import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as Vscode from "../../vscode";

Vitest.describe("reading the document", () => {
    Vitest.it("gives the document as it stands", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        const document = session.document;

        Vitest.expect(document.cells).toEqual([
            new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
        ]);
    });

    Vitest.it(
        "changing the document it gives leaves the session's document as it was",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

            const document = session.document;
            document.setCells([]);

            Vitest.expect(session.document.cells).toEqual([
                new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
            ]);
        },
    );
});
