import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Storydoc from "authordoc/storydoc";

import * as TextEdit from "../../../extension/webview/components/TextEdit";
import * as CellTextChangeController from "../../../extension/webview/model_controllers/cell_text_change_controller";

Vitest.describe("TextEdit", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controller: CellTextChangeController.CellTextChangeController;

    function renderTheModel(): void {
        const shownCell = authorDocument.cellWithId(
            "selected-cell",
        ) as MarkdownCell.MarkdownCell;
        root.render(
            <TextEdit.TextEdit
                id="selected-cell"
                text={shownCell.markdownText}
            />,
        );
    }

    Vitest.beforeEach(async () => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        page = document.createElement("div");
        document.body.replaceChildren(page);
        root = ReactDomClient.createRoot(page);
        const cell = new MarkdownCell.MarkdownCell(
            "abc",
            false,
            "selected-cell",
        );
        authorDocument = Storydoc.Document.fromCells([cell]);
        controller = new CellTextChangeController.CellTextChangeController(
            authorDocument,
            "selected-cell",
            renderTheModel,
        );
        controller.attach(page);
        await React.act(async () => {
            renderTheModel();
        });
    });

    Vitest.afterEach(async () => {
        controller.detach();
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it("displays the model's text", () => {
        const textEdit = document.getElementById(
            "selected-cell",
        ) as HTMLTextAreaElement;
        Vitest.expect(textEdit.value).toBe("abc");
    });

    Vitest.it("controller changes the model on text change", async () => {
        const textEdit = document.getElementById(
            "selected-cell",
        ) as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(textEdit, "changed abc");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        const changedCell = authorDocument.cellWithId(
            "selected-cell",
        ) as MarkdownCell.MarkdownCell;
        Vitest.expect(changedCell.markdownText).toBe("changed abc");
    });

    Vitest.it(
        "displayed text changes as a result of a model change",
        async () => {
            const changedCell = authorDocument.cellWithId(
                "selected-cell",
            ) as MarkdownCell.MarkdownCell;

            changedCell.setMarkdownText("changed abc");
            authorDocument.setCell(changedCell);
            await React.act(async () => {
                renderTheModel();
            });

            const textEdit = document.getElementById(
                "selected-cell",
            ) as HTMLTextAreaElement;
            Vitest.expect(textEdit.value).toBe("changed abc");
        },
    );

    Vitest.it(
        "displayed text changes as a result of the editing only through the model",
        async () => {
            const textEdit = document.getElementById(
                "selected-cell",
            ) as HTMLTextAreaElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLTextAreaElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(textEdit, "changed abc");
                textEdit.dispatchEvent(new Event("input", { bubbles: true }));
            });

            Vitest.expect(textEdit.value).toBe("changed abc");
        },
    );

    Vitest.it(
        "allows custom controller to operate through html api",
        async () => {
            const textEdit = document.getElementById(
                "selected-cell",
            ) as HTMLTextAreaElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLTextAreaElement.prototype,
                "value",
            )!;

            textEdit.style.backgroundColor = "rgb(18, 52, 86)";
            await React.act(async () => {
                valueProperty.set!.call(textEdit, "changed abc");
                textEdit.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const textEditAfterTheChange = document.getElementById(
                "selected-cell",
            ) as HTMLTextAreaElement;
            Vitest.expect(textEditAfterTheChange.style.backgroundColor).toBe(
                "rgb(18, 52, 86)",
            );
        },
    );
});

Vitest.describe("TextEdit with three cells", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controllers: CellTextChangeController.CellTextChangeController[];

    function renderTheModel(): void {
        const firstCell = authorDocument.cellWithId(
            "first-cell",
        ) as MarkdownCell.MarkdownCell;
        const secondCell = authorDocument.cellWithId(
            "second-cell",
        ) as MarkdownCell.MarkdownCell;
        const thirdCell = authorDocument.cellWithId(
            "third-cell",
        ) as MarkdownCell.MarkdownCell;
        root.render(
            <>
                <TextEdit.TextEdit
                    id="first-cell"
                    text={firstCell.markdownText}
                />
                <TextEdit.TextEdit
                    id="second-cell"
                    text={secondCell.markdownText}
                />
                <TextEdit.TextEdit
                    id="third-cell"
                    text={thirdCell.markdownText}
                />
            </>,
        );
    }

    Vitest.beforeEach(async () => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        page = document.createElement("div");
        document.body.replaceChildren(page);
        root = ReactDomClient.createRoot(page);
        const firstCell = new MarkdownCell.MarkdownCell(
            "abc",
            false,
            "first-cell",
        );
        const secondCell = new MarkdownCell.MarkdownCell(
            "def",
            false,
            "second-cell",
        );
        const thirdCell = new MarkdownCell.MarkdownCell(
            "ghi",
            false,
            "third-cell",
        );
        authorDocument = Storydoc.Document.fromCells([
            firstCell,
            secondCell,
            thirdCell,
        ]);
        const firstCellController =
            new CellTextChangeController.CellTextChangeController(
                authorDocument,
                "first-cell",
                renderTheModel,
            );
        const secondCellController =
            new CellTextChangeController.CellTextChangeController(
                authorDocument,
                "second-cell",
                renderTheModel,
            );
        const thirdCellController =
            new CellTextChangeController.CellTextChangeController(
                authorDocument,
                "third-cell",
                renderTheModel,
            );
        controllers = [
            firstCellController,
            secondCellController,
            thirdCellController,
        ];
        for (const controller of controllers) {
            controller.attach(page);
        }
        await React.act(async () => {
            renderTheModel();
        });
    });

    Vitest.afterEach(async () => {
        for (const controller of controllers) {
            controller.detach();
        }
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it(
        "controllers change only the model of the cell whose text changed",
        async () => {
            const textEdit = document.getElementById(
                "second-cell",
            ) as HTMLTextAreaElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLTextAreaElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(textEdit, "changed def");
                textEdit.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const firstCell = authorDocument.cellWithId(
                "first-cell",
            ) as MarkdownCell.MarkdownCell;
            const secondCell = authorDocument.cellWithId(
                "second-cell",
            ) as MarkdownCell.MarkdownCell;
            const thirdCell = authorDocument.cellWithId(
                "third-cell",
            ) as MarkdownCell.MarkdownCell;
            Vitest.expect([
                firstCell.markdownText,
                secondCell.markdownText,
                thirdCell.markdownText,
            ]).toEqual(["abc", "changed def", "ghi"]);
        },
    );
});
