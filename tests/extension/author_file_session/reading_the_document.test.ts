import * as Vitest from "vitest";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as Vscode from "../vscode";

Vitest.describe("reading the document", () => {
    Vitest.it("gives the document as it stands", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        const document = session.document;

        Vitest.expect(document.serialize()).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
    });

    Vitest.it(
        "changing the document it gives leaves the session's document as it was",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

            const document = session.document;
            document.setCells([]);
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const savedText = Vscode.files.get("/stories/the_door.author");

            Vitest.expect(savedText).toBe(
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
        },
    );
});
