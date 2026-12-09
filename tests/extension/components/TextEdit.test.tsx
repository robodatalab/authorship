import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Storydoc from "authordoc/storydoc";

import * as TextEdit from "../../../extension/webview/components/TextEdit";
import * as CellTextChangeController from "../../../extension/webview/model_controllers/cell_text_change_controller";
import * as EditedCellHighlightController from "../../../extension/webview/view_controllers/edited_cell_highlight_controller";

Vitest.describe("TextEdit", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controller: CellTextChangeController.CellTextChangeController;

    function renderTheModel(): void {
        const cells =
            authorDocument.cells as readonly MarkdownCell.MarkdownCell[];
        root.render(
            <>
                {cells.map((cell) => (
                    <TextEdit.TextEdit
                        key={cell.uniqueId}
                        id={cell.uniqueId}
                        text={cell.markdownText}
                    />
                ))}
            </>,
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
    let cellContentController: CellTextChangeController.CellTextChangeController;

    function renderTheModel(): void {
        const cells =
            authorDocument.cells as readonly MarkdownCell.MarkdownCell[];
        root.render(
            <>
                {cells.map((cell) => (
                    <TextEdit.TextEdit
                        key={cell.uniqueId}
                        id={cell.uniqueId}
                        text={cell.markdownText}
                    />
                ))}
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
        cellContentController =
            new CellTextChangeController.CellTextChangeController(
                authorDocument,
                renderTheModel,
            );
        cellContentController.attach(page);
        await React.act(async () => {
            renderTheModel();
        });
    });

    Vitest.afterEach(async () => {
        cellContentController.detach();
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

Vitest.describe("TextEdit in a two-panel layout", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controller: CellTextChangeController.CellTextChangeController;
    let highlightController: EditedCellHighlightController.EditedCellHighlightController;

    function renderTheModel(): void {
        const leftPanelCells = ["first-cell", "second-cell"].map(
            (cellId) =>
                authorDocument.cellWithId(cellId) as MarkdownCell.MarkdownCell,
        );
        const rightPanelCells = ["third-cell", "fourth-cell"].map(
            (cellId) =>
                authorDocument.cellWithId(cellId) as MarkdownCell.MarkdownCell,
        );
        root.render(
            <div className="panels">
                <section className="panel">
                    <h2>Left</h2>
                    {leftPanelCells.map((cell) => (
                        <article key={cell.uniqueId} className="card">
                            <header>{cell.uniqueId}</header>
                            <div className="card-body">
                                <TextEdit.TextEdit
                                    id={cell.uniqueId}
                                    text={cell.markdownText}
                                />
                            </div>
                        </article>
                    ))}
                </section>
                <section className="panel">
                    <h2>Right</h2>
                    <ul>
                        {rightPanelCells.map((cell) => (
                            <li key={cell.uniqueId}>
                                <label>
                                    {cell.uniqueId}
                                    <TextEdit.TextEdit
                                        id={cell.uniqueId}
                                        text={cell.markdownText}
                                    />
                                </label>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>,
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
        const fourthCell = new MarkdownCell.MarkdownCell(
            "jkl",
            false,
            "fourth-cell",
        );
        authorDocument = Storydoc.Document.fromCells([
            firstCell,
            secondCell,
            thirdCell,
            fourthCell,
        ]);
        controller = new CellTextChangeController.CellTextChangeController(
            authorDocument,
            renderTheModel,
        );
        controller.attach(page);
        highlightController =
            new EditedCellHighlightController.EditedCellHighlightController(
                "rgb(255, 243, 205)",
            );
        highlightController.attach(page);
        await React.act(async () => {
            renderTheModel();
        });
    });

    Vitest.afterEach(async () => {
        highlightController.detach();
        controller.detach();
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it(
        "controller changes only the model of the cell whose text changed",
        async () => {
            const textEdit = document.getElementById(
                "third-cell",
            ) as HTMLTextAreaElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLTextAreaElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(textEdit, "changed ghi");
                textEdit.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const cells =
                authorDocument.cells as readonly MarkdownCell.MarkdownCell[];
            const texts = cells.map((cell) => cell.markdownText);
            Vitest.expect(texts).toEqual(["abc", "def", "changed ghi", "jkl"]);
        },
    );

    Vitest.it("highlights the edited cell", async () => {
        const textEdit = document.getElementById(
            "third-cell",
        ) as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(textEdit, "changed ghi");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        const cellIds = [
            "first-cell",
            "second-cell",
            "third-cell",
            "fourth-cell",
        ];
        const textEdits = cellIds.map(
            (cellId) => document.getElementById(cellId) as HTMLTextAreaElement,
        );
        const backgrounds = textEdits.map(
            (shownTextEdit) => shownTextEdit.style.backgroundColor,
        );
        Vitest.expect(backgrounds).toEqual(["", "", "rgb(255, 243, 205)", ""]);
    });

    Vitest.it("moves the highlight to the next edited cell", async () => {
        const thirdTextEdit = document.getElementById(
            "third-cell",
        ) as HTMLTextAreaElement;
        const firstTextEdit = document.getElementById(
            "first-cell",
        ) as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(thirdTextEdit, "changed ghi");
            thirdTextEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            valueProperty.set!.call(firstTextEdit, "changed abc");
            firstTextEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        const cellIds = [
            "first-cell",
            "second-cell",
            "third-cell",
            "fourth-cell",
        ];
        const textEdits = cellIds.map(
            (cellId) => document.getElementById(cellId) as HTMLTextAreaElement,
        );
        const backgrounds = textEdits.map(
            (shownTextEdit) => shownTextEdit.style.backgroundColor,
        );
        Vitest.expect(backgrounds).toEqual(["rgb(255, 243, 205)", "", "", ""]);
    });
});
