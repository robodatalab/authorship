import * as Vitest from "vitest";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the command that runs a cell", () => {
    Vitest.it(
        "goes to the cell of the kind it runs, and to no other",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one"),
                    new BlurbCell.BlurbCell("", false, "b1"),
                ],
                cellDrawings: {
                    markdown: () => (
                        <AuthorFileEditorCell.AuthorFileEditorCellRun />
                    ),
                    blurb: () => (
                        <AuthorFileEditorCell.AuthorFileEditorCellRun />
                    ),
                },
                commands: [
                    {
                        ...CanvasTestHarness.command("writeBlurb", "run"),
                        runsCellsOfKind: "blurb",
                    },
                ],
            });

            const runButtons = document.querySelectorAll(
                "[aria-label='Write this section']",
            );
            Vitest.expect(runButtons).toHaveLength(1);

            await CanvasTestHarness.click(runButtons[0]);

            Vitest.expect(CanvasTestHarness.posted).toEqual([
                {
                    type: "invoke",
                    commandName: "writeBlurb",
                    commandArguments: { cellId: "b1" },
                },
            ]);
        },
    );
});
