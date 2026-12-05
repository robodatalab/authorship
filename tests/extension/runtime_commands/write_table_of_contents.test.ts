import * as Vitest from "vitest";

import * as WriteTableOfContents from "../../../extension/vscode_runtime/runtime_commands/write_table_of_contents";
import type * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as OpenStory from "./open_story";

const A_STORY_WITH_A_TABLE_OF_CONTENTS_CELL = `
<!-- cell: contents id="toc" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c3" -->
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

Vitest.describe(
    "WriteTableOfContentsCommand — writes the table of contents",
    () => {
        Vitest.it("lists the chapters, in the order they stand in", () => {
            const session = OpenStory.openStory(
                A_STORY_WITH_A_TABLE_OF_CONTENTS_CELL,
            );

            WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                cellId: "toc",
            }).invoke(session);

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. The Door\n1. The Bell",
            );
        });

        Vitest.it("writes an untitled chapter as one", () => {
            const session = OpenStory.openStory(
                '<!-- cell: contents id="toc" -->\n\n<!-- cell: chapter id="c1" -->\n',
            );

            WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                cellId: "toc",
            }).invoke(session);

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. Untitled",
            );
        });

        Vitest.it("lists a part above the chapters written under it", () => {
            const session = OpenStory.openStory(`
<!-- cell: contents id="toc" -->

<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: part title="Book Two" id="p2" -->

<!-- cell: chapter title="The Bell" id="c2" -->
`);

            WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                cellId: "toc",
            }).invoke(session);

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. Book One\n    1. The Door\n1. Book Two\n    1. The Bell",
            );
        });

        Vitest.it(
            "leaves out a divider, and the chapters around it stand alone",
            () => {
                const session = OpenStory.openStory(`
<!-- cell: contents id="toc" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: divider id="d1" -->

<!-- cell: chapter title="The Bell" id="c2" -->
`);

                WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                    cellId: "toc",
                }).invoke(session);

                const tableOfContents = session.document
                    .cells[0] as TableOfContentsCell.TableOfContentsCell;
                Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                    "1. The Door\n1. The Bell",
                );
            },
        );

        Vitest.it("writes nothing into a story with no chapters", () => {
            const session = OpenStory.openStory(
                '<!-- cell: contents id="toc" -->\n',
            );

            WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                cellId: "toc",
            }).invoke(session);

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe("");
        });

        Vitest.it("writes nothing when there is no cell at that index", () => {
            const session = OpenStory.openStory(
                A_STORY_WITH_A_TABLE_OF_CONTENTS_CELL,
            );
            WriteTableOfContents.WriteTableOfContentsCommand.deserialize({
                cellId: "nowhere",
            }).invoke(session);
            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe("");
        });
    },
);
