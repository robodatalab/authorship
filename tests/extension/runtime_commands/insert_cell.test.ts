import * as Vitest from "vitest";

import * as InsertCell from "../../../extension/vscode_runtime/runtime_commands/insert_cell";
import * as OpenStory from "./open_story";

Vitest.describe("InsertCellCommand — inserts a cell", () => {
    Vitest.it(
        "puts the new cell before the one it was asked to precede",
        () => {
            const session = OpenStory.storyOfThreeCells();

            InsertCell.InsertCellCommand.deserialize({
                beforeCellId: "c2",
                cellKind: "note",
            }).invoke(session);

            Vitest.expect(
                session.document.cells.map((cell) => cell.kind),
            ).toEqual(["chapter", "note", "markdown", "markdown"]);
        },
    );

    Vitest.it("starts it as a blank of its kind", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c2",
            cellKind: "chapter",
        }).invoke(session);

        Vitest.expect(session.document.cells[1]).toMatchObject({
            kind: "chapter",
            title: "",
            source: "",
        });
    });

    Vitest.it("starts a salient concept untitled", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c2",
            cellKind: "salient-concept",
        }).invoke(session);

        Vitest.expect(session.document.cells[1]).toMatchObject({
            kind: "salient-concept",
            title: "",
            references: [],
        });
    });

    Vitest.it("puts it at the end when it precedes no cell at all", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: null,
            cellKind: "note",
        }).invoke(session);

        Vitest.expect(session.document.cells[3].kind).toBe("note");
    });

    Vitest.it("puts it at the top when it precedes the first cell", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c1",
            cellKind: "note",
        }).invoke(session);

        Vitest.expect(session.document.cells[0].kind).toBe("note");
    });

    Vitest.it(
        "puts it at the end when it precedes a cell the document has not got",
        () => {
            const session = OpenStory.storyOfThreeCells();

            InsertCell.InsertCellCommand.deserialize({
                beforeCellId: "nowhere",
                cellKind: "note",
            }).invoke(session);

            Vitest.expect(session.document.cells[3].kind).toBe("note");
        },
    );
});
