import * as Vitest from "vitest";

import * as FoldCell from "../../../extension/vscode_runtime/runtime_commands/fold_cell";
import * as OpenStory from "./open_story";

Vitest.describe("FoldCellCommand — folds a cell", () => {
    Vitest.it(
        "folds the cell it is given, and unfolds it when that is what it was registered to do",
        () => {
            const session = OpenStory.storyOfThreeCells();
            new FoldCell.FoldCellCommand("c2", true).invoke(session);
            Vitest.expect(session.document.cells[1].getFolded()).toBe(true);

            new FoldCell.FoldCellCommand("c2", false).invoke(session);
            Vitest.expect(session.document.cells[1].getFolded()).toBe(false);
        },
    );

    Vitest.it(
        "leaves the document alone when there is no cell at that index",
        () => {
            const session = OpenStory.storyOfThreeCells();
            new FoldCell.FoldCellCommand("nowhere", true).invoke(session);
            Vitest.expect(session.document.text).not.toContain("folded");
        },
    );
});
