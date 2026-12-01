import * as Vitest from "vitest";

import * as FixProse from "../../../extension/vscode_runtime/runtime_commands/fix_prose";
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
            Vitest.expect(session.document.cells[1].source).toBe(
                "She opened the door.",
            );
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
            Vitest.expect(session.document.cells[1].source).toBe(
                "She saw the door.",
            );
        },
    );
});
