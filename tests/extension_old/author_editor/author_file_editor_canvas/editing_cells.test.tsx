import * as Vitest from "vitest";
import * as React from "react";
import * as MarkdownEditor from "../../../../extension/webview/markdown/MarkdownEditor";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("editing cells in the canvas", () => {
    Vitest.it(
        "the cell being edited stops being edited when another is double clicked",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell(
                        "# Header 1",
                        "first-editor",
                    ),
                    CanvasTestHarness.markdownCell(
                        "# Header 2",
                        "second-editor",
                    ),
                ],
                cellDrawings: {
                    markdown: (cell) => {
                        const markdownCell = cell as MarkdownCell.MarkdownCell;
                        return (
                            <MarkdownEditor.MarkdownEditor
                                id={markdownCell.uniqueId}
                                disabled={true}
                                markdown={markdownCell.markdownText}
                            />
                        );
                    },
                },
            });
            await React.act(async () => {
                document
                    .getElementById("first-editor")!
                    .dispatchEvent(
                        new MouseEvent("dblclick", { bubbles: true }),
                    );
            });

            await React.act(async () => {
                document
                    .getElementById("second-editor")!
                    .dispatchEvent(
                        new MouseEvent("dblclick", { bubbles: true }),
                    );
            });

            Vitest.expect(
                document.getElementById("first-editor")!.innerHTML,
            ).toBe("<h1>Header 1</h1>\n");
        },
    );
});
