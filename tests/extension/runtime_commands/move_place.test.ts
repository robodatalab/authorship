import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as MovePlace from "../../../extension/vscode_runtime/runtime_commands/move_place";
import type * as PlaceCell from "authordoc/storydoc/cells/place_cell";

Vitest.describe("MovePlaceCommand — moves a place within another", () => {
    Vitest.it.each([
        [
            "puts it within the place given, before the cell given",
            "hg",
            "hv",
            "en",
            ["en", "hg", "hv", "ln", "v1"],
            "en",
        ],
        [
            "moves it to the place given",
            "ln",
            "hg",
            "hg",
            ["en", "hv", "ln", "hg", "v1"],
            "hg",
        ],
        [
            "takes it out of its parent, given none",
            "hv",
            "v1",
            "",
            ["en", "ln", "hg", "hv", "v1"],
            "",
        ],
        [
            "takes it out of its parent, given a cell that is not a place",
            "hv",
            "v1",
            "v1",
            ["en", "ln", "hg", "hv", "v1"],
            "",
        ],
    ])(
        "%s",
        (
            _,
            placeCellId,
            beforeCellId,
            parentCellId,
            expectedCellIds,
            expectedParent,
        ) => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->

<!-- cell: character id="v1" title="Varn" -->
`,
            );

            new MovePlace.MovePlaceCommand(
                placeCellId,
                beforeCellId,
                parentCellId,
            ).invoke(session);

            const cellIds = session.document.cells.map((cell) => cell.uniqueId);
            const place = session.document.cellWithId(
                placeCellId,
            ) as PlaceCell.PlaceCell;
            Vitest.expect([cellIds, place.parentId]).toEqual([
                expectedCellIds,
                expectedParent,
            ]);
        },
    );
});
