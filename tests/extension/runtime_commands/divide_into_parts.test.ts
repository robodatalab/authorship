import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as DivideIntoParts from "../../../extension/vscode_runtime/runtime_commands/divide_into_parts";
import * as Vscode from "../vscode";

Vitest.describe(
    "DivideIntoPartsCommand — divides the document into parts",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
        });

        Vitest.it("writes one file per divider the author placed", async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: divider id="d1" -->

<!-- cell: chapter title="Two" id="c3" -->

<!-- cell: markdown id="c4" -->

He heard the bell.
`,
            );

            await new DivideIntoParts.DivideIntoPartsCommand().invoke(session);

            Vitest.expect([...Vscode.files.keys()].sort()).toEqual([
                "/stories/story.author/../parts/part_1.author",
                "/stories/story.author/../parts/part_2.author",
            ]);
            const firstPart = Storydoc.Document.deserialize(
                Vscode.files.get(
                    "/stories/story.author/../parts/part_1.author",
                ) ?? "",
            );
            const secondPart = Storydoc.Document.deserialize(
                Vscode.files.get(
                    "/stories/story.author/../parts/part_2.author",
                ) ?? "",
            );
            const firstPartExpected = Storydoc.Document.deserialize(`
<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`);
            const secondPartExpected = Storydoc.Document.deserialize(`
<!-- cell: chapter title="Two" id="c3" -->

<!-- cell: markdown id="c4" -->

He heard the bell.
`);
            Vitest.expect([firstPart.cells, secondPart.cells]).toEqual([
                firstPartExpected.cells,
                secondPartExpected.cells,
            ]);
        });

        Vitest.it(
            "writes no files when the author placed no dividers",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`,
                );

                await new DivideIntoParts.DivideIntoPartsCommand().invoke(
                    session,
                );

                Vitest.expect([...Vscode.files.keys()]).toEqual([]);
            },
        );
    },
);
