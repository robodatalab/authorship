import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as WriteTableOfContents from "../../../extension/vscode_runtime/runtime_commands/write_table_of_contents";
import type * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";

Vitest.describe(
    "WriteTableOfContentsCommand — writes the table of contents",
    () => {
        Vitest.it("lists the chapters, in the order they stand in", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: contents id="toc" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c3" -->
`,
            );

            new WriteTableOfContents.WriteTableOfContentsCommand("toc").invoke(
                session,
            );

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. The Door\n1. The Bell",
            );
        });

        Vitest.it("writes an untitled chapter as one", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: contents id="toc" -->

<!-- cell: chapter id="c1" -->
`,
            );

            new WriteTableOfContents.WriteTableOfContentsCommand("toc").invoke(
                session,
            );

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. Untitled",
            );
        });

        Vitest.it("lists a part above the chapters written under it", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: contents id="toc" -->

<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: part title="Book Two" id="p2" -->

<!-- cell: chapter title="The Bell" id="c2" -->
`,
            );

            new WriteTableOfContents.WriteTableOfContentsCommand("toc").invoke(
                session,
            );

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                "1. Book One\n    1. The Door\n1. Book Two\n    1. The Bell",
            );
        });

        Vitest.it(
            "leaves out a divider, and the chapters around it stand alone",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: contents id="toc" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: divider id="d1" -->

<!-- cell: chapter title="The Bell" id="c2" -->
`,
                );

                new WriteTableOfContents.WriteTableOfContentsCommand(
                    "toc",
                ).invoke(session);

                const tableOfContents = session.document
                    .cells[0] as TableOfContentsCell.TableOfContentsCell;
                Vitest.expect(tableOfContents.tableOfContentsText).toBe(
                    "1. The Door\n1. The Bell",
                );
            },
        );

        Vitest.it("writes nothing into a story with no chapters", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: contents id="toc" -->
`,
            );

            new WriteTableOfContents.WriteTableOfContentsCommand("toc").invoke(
                session,
            );

            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe("");
        });

        Vitest.it("writes nothing when there is no cell at that index", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: contents id="toc" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c3" -->
`,
            );
            new WriteTableOfContents.WriteTableOfContentsCommand(
                "nowhere",
            ).invoke(session);
            const tableOfContents = session.document
                .cells[0] as TableOfContentsCell.TableOfContentsCell;
            Vitest.expect(tableOfContents.tableOfContentsText).toBe("");
        });
    },
);
