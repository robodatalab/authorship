import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";
import * as Storydoc from "authordoc/storydoc";

import * as PropertyPane from "../../../extension/webview/components/PropertyPane";
import * as CellPropertyChangeController from "../../../extension/webview/model_controllers/cell_property_change_controller";
import * as EditedCellHighlightController from "../../../extension/webview/view_controllers/edited_cell_highlight_controller";

Vitest.describe("PropertyPane", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controller: CellPropertyChangeController.CellPropertyChangeController;

    function renderTheModel(): void {
        const cells =
            authorDocument.cells as readonly TitlePageCell.TitlePageCell[];
        root.render(
            <>
                {cells.map((cell) => (
                    <PropertyPane.PropertyPane
                        key={cell.uniqueId}
                        id={cell.uniqueId}
                        properties={{ title: cell.title, author: cell.author }}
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
        const cell = new TitlePageCell.TitlePageCell(
            "The Lantern",
            "",
            "Alice",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "selected-cell",
        );
        authorDocument = Storydoc.Document.fromCells([cell]);
        controller = new CellPropertyChangeController.CellPropertyChangeController(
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

    Vitest.it("displays the model's properties", () => {
        const propertyPane = document.getElementById(
            "selected-cell",
        ) as HTMLFormElement;
        const fields = ["title", "author"].map(
            (key) => propertyPane.elements.namedItem(key) as HTMLInputElement,
        );
        const values = fields.map((field) => field.value);
        Vitest.expect(values).toEqual(["The Lantern", "Alice"]);
    });

    Vitest.it("controller changes the model on property change", async () => {
        const propertyPane = document.getElementById(
            "selected-cell",
        ) as HTMLFormElement;
        const authorField = propertyPane.elements.namedItem(
            "author",
        ) as HTMLInputElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(authorField, "Bob");
            authorField.dispatchEvent(new Event("input", { bubbles: true }));
        });

        const changedCell = authorDocument.cellWithId(
            "selected-cell",
        ) as TitlePageCell.TitlePageCell;
        Vitest.expect(changedCell.author).toBe("Bob");
    });

    Vitest.it(
        "displayed property changes as a result of a model change",
        async () => {
            const changedCell = new TitlePageCell.TitlePageCell(
                "The Lantern",
                "",
                "Bob",
                "",
                "",
                "",
                "",
                "",
                "",
                "",
                false,
                "selected-cell",
            );

            authorDocument.setCell(changedCell);
            await React.act(async () => {
                renderTheModel();
            });

            const propertyPane = document.getElementById(
                "selected-cell",
            ) as HTMLFormElement;
            const authorField = propertyPane.elements.namedItem(
                "author",
            ) as HTMLInputElement;
            Vitest.expect(authorField.value).toBe("Bob");
        },
    );

    Vitest.it(
        "displayed property changes as a result of the editing only through the model",
        async () => {
            const propertyPane = document.getElementById(
                "selected-cell",
            ) as HTMLFormElement;
            const authorField = propertyPane.elements.namedItem(
                "author",
            ) as HTMLInputElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(authorField, "Bob");
                authorField.dispatchEvent(new Event("input", { bubbles: true }));
            });

            Vitest.expect(authorField.value).toBe("Bob");
        },
    );

    Vitest.it(
        "allows custom controller to operate through html api",
        async () => {
            const propertyPane = document.getElementById(
                "selected-cell",
            ) as HTMLFormElement;
            const authorField = propertyPane.elements.namedItem(
                "author",
            ) as HTMLInputElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!;

            authorField.style.backgroundColor = "rgb(18, 52, 86)";
            await React.act(async () => {
                valueProperty.set!.call(authorField, "Bob");
                authorField.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const propertyPaneAfterTheChange = document.getElementById(
                "selected-cell",
            ) as HTMLFormElement;
            const authorFieldAfterTheChange =
                propertyPaneAfterTheChange.elements.namedItem(
                    "author",
                ) as HTMLInputElement;
            Vitest.expect(authorFieldAfterTheChange.style.backgroundColor).toBe(
                "rgb(18, 52, 86)",
            );
        },
    );
});

Vitest.describe("PropertyPane with three cells", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let cellContentController: CellPropertyChangeController.CellPropertyChangeController;

    function renderTheModel(): void {
        const cells =
            authorDocument.cells as readonly TitlePageCell.TitlePageCell[];
        root.render(
            <>
                {cells.map((cell) => (
                    <PropertyPane.PropertyPane
                        key={cell.uniqueId}
                        id={cell.uniqueId}
                        properties={{ title: cell.title, author: cell.author }}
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
        const firstCell = new TitlePageCell.TitlePageCell(
            "The Lantern",
            "",
            "Alice",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "first-cell",
        );
        const secondCell = new TitlePageCell.TitlePageCell(
            "The Harbour",
            "",
            "Bob",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "second-cell",
        );
        const thirdCell = new TitlePageCell.TitlePageCell(
            "The Orchard",
            "",
            "Carol",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "third-cell",
        );
        authorDocument = Storydoc.Document.fromCells([
            firstCell,
            secondCell,
            thirdCell,
        ]);
        cellContentController =
            new CellPropertyChangeController.CellPropertyChangeController(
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
        "controllers change only the model of the cell whose property changed",
        async () => {
            const propertyPane = document.getElementById(
                "second-cell",
            ) as HTMLFormElement;
            const authorField = propertyPane.elements.namedItem(
                "author",
            ) as HTMLInputElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(authorField, "Bruno");
                authorField.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const firstCell = authorDocument.cellWithId(
                "first-cell",
            ) as TitlePageCell.TitlePageCell;
            const secondCell = authorDocument.cellWithId(
                "second-cell",
            ) as TitlePageCell.TitlePageCell;
            const thirdCell = authorDocument.cellWithId(
                "third-cell",
            ) as TitlePageCell.TitlePageCell;
            Vitest.expect([
                firstCell.author,
                secondCell.author,
                thirdCell.author,
            ]).toEqual(["Alice", "Bruno", "Carol"]);
        },
    );
});

Vitest.describe("PropertyPane in a two-panel layout", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let controller: CellPropertyChangeController.CellPropertyChangeController;
    let highlightController: EditedCellHighlightController.EditedCellHighlightController;

    function renderTheModel(): void {
        const leftPanelCells = ["first-cell", "second-cell"].map(
            (cellId) =>
                authorDocument.cellWithId(
                    cellId,
                ) as TitlePageCell.TitlePageCell,
        );
        const rightPanelCells = ["third-cell", "fourth-cell"].map(
            (cellId) =>
                authorDocument.cellWithId(
                    cellId,
                ) as TitlePageCell.TitlePageCell,
        );
        root.render(
            <div className="panels">
                <section className="panel">
                    <h2>Left</h2>
                    {leftPanelCells.map((cell) => (
                        <article key={cell.uniqueId} className="card">
                            <header>{cell.uniqueId}</header>
                            <div className="card-body">
                                <PropertyPane.PropertyPane
                                    id={cell.uniqueId}
                                    properties={{
                                        title: cell.title,
                                        author: cell.author,
                                    }}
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
                                {cell.uniqueId}
                                <PropertyPane.PropertyPane
                                    id={cell.uniqueId}
                                    properties={{
                                        title: cell.title,
                                        author: cell.author,
                                    }}
                                />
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
        const firstCell = new TitlePageCell.TitlePageCell(
            "The Lantern",
            "",
            "Alice",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "first-cell",
        );
        const secondCell = new TitlePageCell.TitlePageCell(
            "The Harbour",
            "",
            "Bob",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "second-cell",
        );
        const thirdCell = new TitlePageCell.TitlePageCell(
            "The Orchard",
            "",
            "Carol",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "third-cell",
        );
        const fourthCell = new TitlePageCell.TitlePageCell(
            "The Mill",
            "",
            "Dave",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            false,
            "fourth-cell",
        );
        authorDocument = Storydoc.Document.fromCells([
            firstCell,
            secondCell,
            thirdCell,
            fourthCell,
        ]);
        controller = new CellPropertyChangeController.CellPropertyChangeController(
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
        "controller changes only the model of the cell whose property changed",
        async () => {
            const propertyPane = document.getElementById(
                "third-cell",
            ) as HTMLFormElement;
            const authorField = propertyPane.elements.namedItem(
                "author",
            ) as HTMLInputElement;
            const valueProperty = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )!;

            await React.act(async () => {
                valueProperty.set!.call(authorField, "Clara");
                authorField.dispatchEvent(new Event("input", { bubbles: true }));
            });

            const cells =
                authorDocument.cells as readonly TitlePageCell.TitlePageCell[];
            const authors = cells.map((cell) => cell.author);
            Vitest.expect(authors).toEqual(["Alice", "Bob", "Clara", "Dave"]);
        },
    );

    Vitest.it("highlights the edited cell", async () => {
        const propertyPane = document.getElementById(
            "third-cell",
        ) as HTMLFormElement;
        const authorField = propertyPane.elements.namedItem(
            "author",
        ) as HTMLInputElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(authorField, "Clara");
            authorField.dispatchEvent(new Event("input", { bubbles: true }));
        });

        const cellIds = [
            "first-cell",
            "second-cell",
            "third-cell",
            "fourth-cell",
        ];
        const propertyPanes = cellIds.map(
            (cellId) => document.getElementById(cellId) as HTMLFormElement,
        );
        const authorFields = propertyPanes.map(
            (shownPropertyPane) =>
                shownPropertyPane.elements.namedItem(
                    "author",
                ) as HTMLInputElement,
        );
        const backgrounds = authorFields.map(
            (shownAuthorField) => shownAuthorField.style.backgroundColor,
        );
        Vitest.expect(backgrounds).toEqual(["", "", "rgb(255, 243, 205)", ""]);
    });

    Vitest.it("moves the highlight to the next edited cell", async () => {
        const thirdPropertyPane = document.getElementById(
            "third-cell",
        ) as HTMLFormElement;
        const firstPropertyPane = document.getElementById(
            "first-cell",
        ) as HTMLFormElement;
        const thirdAuthorField = thirdPropertyPane.elements.namedItem(
            "author",
        ) as HTMLInputElement;
        const firstAuthorField = firstPropertyPane.elements.namedItem(
            "author",
        ) as HTMLInputElement;
        const valueProperty = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            valueProperty.set!.call(thirdAuthorField, "Clara");
            thirdAuthorField.dispatchEvent(
                new Event("input", { bubbles: true }),
            );
        });
        await React.act(async () => {
            valueProperty.set!.call(firstAuthorField, "Anna");
            firstAuthorField.dispatchEvent(
                new Event("input", { bubbles: true }),
            );
        });

        const cellIds = [
            "first-cell",
            "second-cell",
            "third-cell",
            "fourth-cell",
        ];
        const propertyPanes = cellIds.map(
            (cellId) => document.getElementById(cellId) as HTMLFormElement,
        );
        const authorFields = propertyPanes.map(
            (shownPropertyPane) =>
                shownPropertyPane.elements.namedItem(
                    "author",
                ) as HTMLInputElement,
        );
        const backgrounds = authorFields.map(
            (shownAuthorField) => shownAuthorField.style.backgroundColor,
        );
        Vitest.expect(backgrounds).toEqual(["rgb(255, 243, 205)", "", "", ""]);
    });
});
