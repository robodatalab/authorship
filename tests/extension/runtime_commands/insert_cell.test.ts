import * as Vitest from "vitest";

import * as InsertCell from "../../../extension/vscode_runtime/runtime_commands/insert_cell";
import type * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import type * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as Parser from "authordoc/storydoc/parser";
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

            const kinds = session.document.cells.map((cell) => {
                const cellAsWritten = cell.serialize();
                const kind = Parser.deserializeKind(cellAsWritten);
                return kind;
            });
            Vitest.expect(kinds).toEqual([
                "chapter",
                "note",
                "markdown",
                "markdown",
            ]);
        },
    );

    Vitest.it("starts it as a blank of its kind", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c2",
            cellKind: "chapter",
        }).invoke(session);

        const chapter = session.document.cells[1] as ChapterCell.ChapterCell;
        const chapterAsWritten = chapter.serialize();
        const kind = Parser.deserializeKind(chapterAsWritten);
        Vitest.expect([kind, chapter.title, chapter.chapterText]).toEqual([
            "chapter",
            "",
            "",
        ]);
    });

    Vitest.it("starts a salient concept untitled", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c2",
            cellKind: "salient-concept",
        }).invoke(session);

        const concept = session.document
            .cells[1] as SalientConceptCell.SalientConceptCell;
        const conceptAsWritten = concept.serialize();
        const kind = Parser.deserializeKind(conceptAsWritten);
        Vitest.expect([kind, concept.title, concept.references]).toEqual([
            "salient-concept",
            "",
            [],
        ]);
    });

    Vitest.it("puts it at the end when it precedes no cell at all", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: null,
            cellKind: "note",
        }).invoke(session);

        const cellAsWritten = session.document.cells[3].serialize();
        const kind = Parser.deserializeKind(cellAsWritten);
        Vitest.expect(kind).toBe("note");
    });

    Vitest.it("puts it at the top when it precedes the first cell", () => {
        const session = OpenStory.storyOfThreeCells();

        InsertCell.InsertCellCommand.deserialize({
            beforeCellId: "c1",
            cellKind: "note",
        }).invoke(session);

        const cellAsWritten = session.document.cells[0].serialize();
        const kind = Parser.deserializeKind(cellAsWritten);
        Vitest.expect(kind).toBe("note");
    });

    Vitest.it(
        "puts it at the end when it precedes a cell the document has not got",
        () => {
            const session = OpenStory.storyOfThreeCells();

            InsertCell.InsertCellCommand.deserialize({
                beforeCellId: "nowhere",
                cellKind: "note",
            }).invoke(session);

            const cellAsWritten = session.document.cells[3].serialize();
            const kind = Parser.deserializeKind(cellAsWritten);
            Vitest.expect(kind).toBe("note");
        },
    );
});
