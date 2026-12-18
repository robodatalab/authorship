import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";

import * as DivideIntoParts from "../../../extension/vscode_runtime/runtime_commands/divide_into_parts";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const FIRST_PART = "/stories/story.author/../parts/part_1.author";
const SECOND_PART = "/stories/story.author/../parts/part_2.author";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

Vitest.describe(
    "DivideIntoPartsCommand — divides the document into parts",
    () => {
        Vitest.it("writes one file per divider the author placed", async () => {
            const session = OpenStory.openStory(`
<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: divider id="d1" -->

<!-- cell: chapter title="Two" id="c3" -->

<!-- cell: markdown id="c4" -->

He heard the bell.
`);

            await new DivideIntoParts.DivideIntoPartsCommand().invoke(session);

            Vitest.expect([...Vscode.files.keys()].sort()).toEqual([
                FIRST_PART,
                SECOND_PART,
            ]);
            const firstPart = Storydoc.Document.deserialize(
                Vscode.files.get(FIRST_PART) ?? "",
            );
            const secondPart = Storydoc.Document.deserialize(
                Vscode.files.get(SECOND_PART) ?? "",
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
                const session = OpenStory.openStory(
                    '<!-- cell: chapter title="One" id="c1" -->\n\n<!-- cell: markdown id="c2" -->\n\nShe saw the door.\n',
                );

                await new DivideIntoParts.DivideIntoPartsCommand().invoke(
                    session,
                );

                Vitest.expect([...Vscode.files.keys()]).toEqual([]);
            },
        );
    },
);
