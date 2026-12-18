import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as MoveCell from "../../../extension/vscode_runtime/runtime_commands/move_cell";

Vitest.describe(
    "MoveCellCommand — moves a cell to stand before another",
    () => {
        Vitest.it.each([
            [
                "puts the cell before the one given",
                "m2",
                "m1",
                ["ch1", "m2", "m1", "ch2", "p1"],
            ],
            [
                "takes the cells a chapter holds with it",
                "ch2",
                "ch1",
                ["ch2", "m2", "ch1", "m1", "p1"],
            ],
            [
                "puts the cell at the end, given none to stand before",
                "m1",
                null,
                ["ch1", "ch2", "m2", "p1", "m1"],
            ],
            [
                "leaves a chapter where it is rather than within itself",
                "ch1",
                "m1",
                ["ch1", "m1", "ch2", "m2", "p1"],
            ],
        ])("%s", (_, cellId, beforeCellId, expected) => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="ch1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="Two" id="ch2" -->

<!-- cell: markdown id="m2" -->

He heard the bell.

<!-- cell: plot title="The bell" id="p1" -->
`,
            );

            new MoveCell.MoveCellCommand(cellId, beforeCellId).invoke(session);

            const cellIds = session.document.cells.map((cell) => cell.uniqueId);
            Vitest.expect(cellIds).toEqual(expected);
        });
    },
);
