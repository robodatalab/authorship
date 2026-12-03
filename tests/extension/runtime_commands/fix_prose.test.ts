import * as Vitest from "vitest";

import * as FixProse from "../../../extension/vscode_runtime/runtime_commands/fix_prose";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as OpenStory from "./open_story";

Vitest.describe("FixProseCommand — fixes one prose error", () => {
    Vitest.it(
        "writes the correct version over the words the error covers",
        () => {
            const session = OpenStory.storyOfThreeCells();
            FixProse.FixProseCommand.deserialize({
                cellId: "c2",
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 7,
                wordsInTheCell: "saw",
                isVisible: true,
                ruleThatFoundTheError: "filter-word",
                isAnErrorOf: "style",
                reasonForError: "It reports.",
                correctVersion: "opened",
            }).invoke(session);
            const cell = session.document.cells[1] as MarkdownCell.MarkdownCell;
            Vitest.expect(cell.markdownText).toBe("She opened the door.");
        },
    );

    Vitest.it(
        "leaves the prose alone when the error carries no correction",
        () => {
            const session = OpenStory.storyOfThreeCells();
            FixProse.FixProseCommand.deserialize({
                cellId: "c2",
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 7,
                wordsInTheCell: "saw",
                isVisible: true,
                ruleThatFoundTheError: "monotony",
                isAnErrorOf: "style",
                reasonForError: "Every sentence opens the same way.",
                correctVersion: "",
            }).invoke(session);
            const cell = session.document.cells[1] as MarkdownCell.MarkdownCell;
            Vitest.expect(cell.markdownText).toBe("She saw the door.");
        },
    );
});
