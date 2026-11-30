import { describe, expect, it } from "vitest";
import {
    AuthorFileEditorCell,
    AuthorFileEditorCellRun,
} from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import { BlurbCell } from "authordoc/cells/blurb_cell";
import {
    markdownCell,
    mountCanvas,
    click,
    posted,
    command,
} from "./canvas_test_harness";

describe("the command that runs a cell", () => {
    it("goes to the cell of the kind it runs, and to no other", async () => {
        await mountCanvas({
            cells: [markdownCell("one"), new BlurbCell("", false, null, "b1")],
            cellDrawings: {
                markdown: () => (
                    <AuthorFileEditorCell
                        sidebar={<AuthorFileEditorCellRun />}
                    />
                ),
                blurb: () => (
                    <AuthorFileEditorCell
                        sidebar={<AuthorFileEditorCellRun />}
                    />
                ),
            },
            commands: [
                { ...command("writeBlurb", "run"), runsCellsOfKind: "blurb" },
            ],
        });

        const runButtons = document.querySelectorAll(
            ".author-file-editor-cell-run",
        );
        expect(runButtons).toHaveLength(1);

        await click(runButtons[0]);

        expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "writeBlurb",
                commandArguments: { cellId: "b1" },
            },
        ]);
    });
});
