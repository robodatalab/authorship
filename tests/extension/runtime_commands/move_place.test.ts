import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as MovePlace from "../../../extension/vscode_runtime/runtime_commands/move_place";
import type * as PlaceCell from "authordoc/storydoc/cells/place_cell";

Vitest.describe("MovePlaceCommand — moves a place within another", () => {
    Vitest.it("puts it within the place given, before the cell given", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->

<!-- cell: character id="v1" title="Varn" -->
`,
        );

        new MovePlace.MovePlaceCommand("hg", "hv", "en").invoke(session);

        const cellIds = session.document.cells.map((cell) => cell.uniqueId);
        const place = session.document.cellWithId("hg") as PlaceCell.PlaceCell;
        Vitest.expect([cellIds, place.parentId]).toEqual([
            ["en", "hg", "hv", "ln", "v1"],
            "en",
        ]);
    });

    Vitest.it("moves it to the place given", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->

<!-- cell: character id="v1" title="Varn" -->
`,
        );

        new MovePlace.MovePlaceCommand("ln", "hg", "hg").invoke(session);

        const cellIds = session.document.cells.map((cell) => cell.uniqueId);
        const place = session.document.cellWithId("ln") as PlaceCell.PlaceCell;
        Vitest.expect([cellIds, place.parentId]).toEqual([
            ["en", "hv", "ln", "hg", "v1"],
            "hg",
        ]);
    });

    Vitest.it("takes it out of its parent, given none", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->

<!-- cell: character id="v1" title="Varn" -->
`,
        );

        new MovePlace.MovePlaceCommand("hv", "v1", "").invoke(session);

        const cellIds = session.document.cells.map((cell) => cell.uniqueId);
        const place = session.document.cellWithId("hv") as PlaceCell.PlaceCell;
        Vitest.expect([cellIds, place.parentId]).toEqual([
            ["en", "ln", "hg", "hv", "v1"],
            "",
        ]);
    });

    Vitest.it(
        "takes it out of its parent, given a cell that is not a place",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->

<!-- cell: character id="v1" title="Varn" -->
`,
            );

            new MovePlace.MovePlaceCommand("hv", "v1", "v1").invoke(session);

            const cellIds = session.document.cells.map((cell) => cell.uniqueId);
            const place = session.document.cellWithId(
                "hv",
            ) as PlaceCell.PlaceCell;
            Vitest.expect([cellIds, place.parentId]).toEqual([
                ["en", "ln", "hg", "hv", "v1"],
                "",
            ]);
        },
    );
});
