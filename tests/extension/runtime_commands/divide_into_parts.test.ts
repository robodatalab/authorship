import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";

import * as DivideManuscript from "../../../extension/vscode_runtime/authordoc_extensions/divide_manuscript";
import * as Vscode from "../vscode";

Vitest.describe(
    "DivideIntoPartsCommand — divides the document into parts",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
        });

        Vitest.it("writes one file per divider the author placed", async () => {
            const story = Storydoc.Document.deserialize(
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: divider id="d1" -->

<!-- cell: chapter title="Two" id="c3" -->

<!-- cell: markdown id="c4" -->

He heard the bell.
`,
            );

            await DivideManuscript.divideManuscript(
                "/stories/story.author",
                story,
            );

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
                const story = Storydoc.Document.deserialize(
                    `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`,
                );

                await DivideManuscript.divideManuscript(
                    "/stories/story.author",
                    story,
                );

                Vitest.expect([...Vscode.files.keys()]).toEqual([]);
            },
        );
    },
);
