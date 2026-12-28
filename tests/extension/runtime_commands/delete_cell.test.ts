import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as DeleteCell from "../../../extension/vscode_runtime/runtime_commands/delete_cell";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as Vscode from "../vscode";

Vitest.describe("DeleteCellCommand — deletes a cell", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
        Vscode.dialogs.answerToTheWarning = undefined;
    });

    Vitest.it(
        "takes out the cell it is given and leaves the rest where they were",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            await new DeleteCell.DeleteCellCommand("c2").invoke(session);
            Vitest.expect(
                session.document.cells.map((cell) => cell.uniqueId),
            ).toEqual(["c1", "c3"]);
        },
    );

    Vitest.it(
        "leaves the document alone when there is no cell at that index",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            await new DeleteCell.DeleteCellCommand("nowhere").invoke(session);
            Vitest.expect(
                session.document.cells.map((cell) => cell.uniqueId),
            ).toEqual(["c1", "c2", "c3"]);
        },
    );

    Vitest.it("asks nothing about a section holding nothing", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
        );

        await new DeleteCell.DeleteCellCommand("c2").invoke(session);

        Vitest.expect(Vscode.shownMessages).toEqual([]);
        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["p1", "c1", "m1"]);
    });
});

Vitest.describe(
    "DeleteCellCommand — deletes a section that holds other cells",
    () => {
        Vitest.beforeEach(() => {
            Vscode.shownMessages.length = 0;
            Vscode.dialogs.answerToTheWarning = undefined;
        });

        Vitest.it("asks the author what is to go with it", async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
            );

            await new DeleteCell.DeleteCellCommand("c1").invoke(session);

            Vitest.expect(Vscode.shownMessages[0]).toBe(
                "Delete “The Door” and the 1 section under it?",
            );
        });

        Vitest.it(
            "counts everything under it, however deep it stands",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
                );

                await new DeleteCell.DeleteCellCommand("p1").invoke(session);

                Vitest.expect(Vscode.shownMessages[0]).toBe(
                    "Delete “Book One” and the 3 sections under it?",
                );
            },
        );

        Vitest.it(
            "takes the whole section when that is what the author asked for",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
                );
                Vscode.dialogs.answerToTheWarning = "Delete All";

                await new DeleteCell.DeleteCellCommand("c1").invoke(session);

                Vitest.expect(
                    session.document.cells.map((cell) => cell.uniqueId),
                ).toEqual(["p1", "c2"]);
            },
        );

        Vitest.it(
            "takes the cell alone and leaves what it held where it stands",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
                );
                Vscode.dialogs.answerToTheWarning = "Only This One";

                await new DeleteCell.DeleteCellCommand("c1").invoke(session);

                Vitest.expect(
                    session.document.cells.map((cell) => cell.uniqueId),
                ).toEqual(["p1", "m1", "c2"]);
            },
        );

        Vitest.it(
            "deletes the cell alone when the author answers neither",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`,
                );

                await new DeleteCell.DeleteCellCommand("p1").invoke(session);

                Vitest.expect(
                    session.document.cells.map((cell) => cell.uniqueId),
                ).toEqual(["c1", "m1", "c2"]);
            },
        );
    },
);

Vitest.describe("DeleteCellCommand — deletes a cell with a suggestion", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
        Vscode.dialogs.answerToTheWarning = undefined;
    });

    Vitest.it("deletes the cell together with its suggestion", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            String.raw`<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nShe saw the door." -->

She saw the door at last.
`,
        );

        await new DeleteCell.DeleteCellCommand("c2").invoke(session);

        Vitest.expect(
            session.document.cells.map((cell) => cell.uniqueId),
        ).toEqual(["c1"]);
    });
});
