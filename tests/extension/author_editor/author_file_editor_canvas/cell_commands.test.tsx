import * as Vitest from "vitest";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the commands on a cell", () => {
    Vitest.it(
        "draws one button for each, inside the cell it belongs to",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [CanvasTestHarness.markdownCell("one")],
                cellDrawings: {
                    markdown: () => (
                        <AuthorFileEditorCell.AuthorFileEditorCellActions />
                    ),
                },
                commands: [
                    CanvasTestHarness.command("foldCell", "cell"),
                    CanvasTestHarness.command("deleteCell", "cell"),
                ],
            });

            Vitest.expect(
                document.querySelectorAll(
                    "[aria-label='Cell actions'] > button",
                ),
            ).toHaveLength(2);
        },
    );

    Vitest.it("asks for the command the button was drawn from", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [CanvasTestHarness.markdownCell("one")],
            cellDrawings: {
                markdown: () => (
                    <AuthorFileEditorCell.AuthorFileEditorCellActions />
                ),
            },
            commands: [
                CanvasTestHarness.command("foldCell", "cell"),
                CanvasTestHarness.command("deleteCell", "cell"),
            ],
        });

        await CanvasTestHarness.click(
            document.querySelectorAll(
                "[aria-label='Cell actions'] > button",
            )[1],
        );

        Vitest.expect(CanvasTestHarness.posted).toEqual([
            {
                type: "invoke",
                commandName: "deleteCell",
                commandArguments: { cellId: "one" },
            },
        ]);
    });

    Vitest.it("asks for the cell the button was drawn beside", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("one"),
                CanvasTestHarness.markdownCell("two"),
            ],
            cellDrawings: {
                markdown: () => (
                    <AuthorFileEditorCell.AuthorFileEditorCellActions />
                ),
            },
            commands: [CanvasTestHarness.command("deleteCell", "cell")],
        });

        for (const button of document.querySelectorAll(
            "[aria-label='Cell actions'] > button",
        )) {
            await CanvasTestHarness.click(button);
        }

        Vitest.expect(
            CanvasTestHarness.posted.map(
                (invocation) => invocation.commandArguments.cellId,
            ),
        ).toEqual(["one", "two"]);
    });
});
