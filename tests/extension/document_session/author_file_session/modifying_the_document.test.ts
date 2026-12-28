import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as Vscode from "../../vscode";

Vitest.describe("modifying the document", () => {
    Vitest.it("replaces the document without suggestions", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        session.modifyDocument(() => {
            const anotherDocument = Storydoc.Document.deserialize(
                `<!-- cell: markdown id="c3" -->

The house was empty.
`,
            );
            return anotherDocument;
        });

        const storyAfterTheChange = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c3" -->

The house was empty.
`,
        );
        Vitest.expect(session.document.cells).toEqual(
            storyAfterTheChange.cells,
        );
    });

    Vitest.it("replaces the document with suggestions", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        session.modifyDocument(() => {
            const anotherDocument = Storydoc.Document.deserialize(
                String.raw`<!-- cell: markdown id="c3" suggestion="<!-- cell: markdown id=\"c3\" --\>\n\nThe house was empty." -->

The house was empty and cold.
`,
            );
            return anotherDocument;
        });

        const storyAfterTheChange = Storydoc.Document.deserialize(
            String.raw`<!-- cell: markdown id="c3" suggestion="<!-- cell: markdown id=\"c3\" --\>\n\nThe house was empty." -->

The house was empty and cold.
`,
        );
        Vitest.expect(session.document.cells).toEqual(
            storyAfterTheChange.cells,
        );
    });

    Vitest.it(
        "a modification that throws leaves the document as it was",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );

            const modifying = () =>
                session.modifyDocument(() => {
                    throw new Error("The modification failed.");
                });
            Vitest.expect(modifying).toThrow("The modification failed.");

            const storyAfterTheChange = Storydoc.Document.deserialize(
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
            Vitest.expect(session.document.cells).toEqual(
                storyAfterTheChange.cells,
            );
        },
    );
});

Vitest.describe("modifying the document asynchronously", () => {
    Vitest.it(
        "replaces the document with the one the modification gives once it is done",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

            await session.modifyDocumentAsync(async () => {
                await Promise.resolve();
                const anotherDocument = Storydoc.Document.deserialize(
                    `<!-- cell: markdown id="c3" -->

The house was empty.
`,
                );
                return anotherDocument;
            });

            const storyAfterTheChange = Storydoc.Document.deserialize(
                `<!-- cell: markdown id="c3" -->

The house was empty.
`,
            );
            Vitest.expect(session.document.cells).toEqual(
                storyAfterTheChange.cells,
            );
        },
    );
});
