import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as AboutCell from "authordoc/storydoc/cells/about_cell";
import * as Storydoc from "authordoc/storydoc";

import * as TextEdit from "../../../extension/webview/components/TextEdit";
import * as PropertyPane from "../../../extension/webview/components/PropertyPane";
import * as CellTextChangeController from "../../../extension/webview/model_controllers/cell_text_change_controller";
import * as CellPropertyChangeController from "../../../extension/webview/model_controllers/cell_property_change_controller";
import * as EditedCellHighlightController from "../../../extension/webview/view_controllers/edited_cell_highlight_controller";

Vitest.describe("TextEdit and PropertyPane in a two-panel layout", () => {
    let page: HTMLDivElement;
    let root: ReactDomClient.Root;
    let authorDocument: Storydoc.Document;
    let textController: CellTextChangeController.CellTextChangeController;
    let propertyController: CellPropertyChangeController.CellPropertyChangeController;
    let highlightController: EditedCellHighlightController.EditedCellHighlightController;

    function renderTheModel(): void {
        const cells = authorDocument.cells as readonly AboutCell.AboutCell[];
        root.render(
            <div className="panels">
                <section className="panel">
                    <h2>Left</h2>
                    {cells.map((cell) => (
                        <article key={cell.uniqueId} className="card">
                            <header>{cell.uniqueId}</header>
                            <div className="card-body">
                                <TextEdit.TextEdit
                                    id={cell.uniqueId}
                                    text={cell.authorsBio}
                                />
                            </div>
                        </article>
                    ))}
                </section>
                <section className="panel">
                    <h2>Right</h2>
                    <ul>
                        {cells.map((cell) => (
                            <li key={cell.uniqueId}>
                                {cell.uniqueId}
                                <PropertyPane.PropertyPane
                                    id={cell.uniqueId}
                                    properties={{
                                        website: cell.website,
                                        substack: cell.substack,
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
        const firstCell = new AboutCell.AboutCell(
            "",
            "alice.example",
            "alice.substack.com",
            "",
            "abc",
            false,
            "first-cell",
        );
        const secondCell = new AboutCell.AboutCell(
            "",
            "bob.example",
            "bob.substack.com",
            "",
            "def",
            false,
            "second-cell",
        );
        const thirdCell = new AboutCell.AboutCell(
            "",
            "carol.example",
            "carol.substack.com",
            "",
            "ghi",
            false,
            "third-cell",
        );
        authorDocument = Storydoc.Document.fromCells([
            firstCell,
            secondCell,
            thirdCell,
        ]);
        textController = new CellTextChangeController.CellTextChangeController(
            authorDocument,
            renderTheModel,
        );
        textController.attach(page);
        propertyController =
            new CellPropertyChangeController.CellPropertyChangeController(
                authorDocument,
                renderTheModel,
            );
        propertyController.attach(page);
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
        propertyController.detach();
        textController.detach();
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it("text displayed in all cells", async () => {
        const cellIds = ["first-cell", "second-cell", "third-cell"];
        const textEdits = cellIds.map(
            (cellId) =>
                document.querySelector(
                    `textarea#${cellId}`,
                ) as HTMLTextAreaElement,
        );
        const propertyPanes = cellIds.map(
            (cellId) => document.forms.namedItem(cellId) as HTMLFormElement,
        );
        const websiteFields = propertyPanes.map(
            (shownPropertyPane) =>
                shownPropertyPane.elements.namedItem(
                    "website",
                ) as HTMLInputElement,
        );
        const edits = [...textEdits, ...websiteFields];
        const texts = edits.map((edit) => edit.value);
        Vitest.expect(texts).toEqual([
            "abc",
            "def",
            "ghi",
            "alice.example",
            "bob.example",
            "carol.example",
        ]);
    });

    Vitest.it("text modified in all cells", async () => {
        const cellIds = ["first-cell", "second-cell", "third-cell"];
        const textEdits = cellIds.map(
            (cellId) =>
                document.querySelector(
                    `textarea#${cellId}`,
                ) as HTMLTextAreaElement,
        );
        const propertyPanes = cellIds.map(
            (cellId) => document.forms.namedItem(cellId) as HTMLFormElement,
        );
        const websiteFields = propertyPanes.map(
            (shownPropertyPane) =>
                shownPropertyPane.elements.namedItem(
                    "website",
                ) as HTMLInputElement,
        );
        const typedBios = ["changed abc", "changed def", "changed ghi"];
        const typedWebsites = [
            "alice.example.org",
            "bob.example.org",
            "carol.example.org",
        ];
        const textValueProperty = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            "value",
        )!;
        const inputValueProperty = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!;

        await React.act(async () => {
            textEdits.forEach((textEdit, cellIndex) => {
                textValueProperty.set!.call(textEdit, typedBios[cellIndex]);
                textEdit.dispatchEvent(new Event("input", { bubbles: true }));
            });
            websiteFields.forEach((websiteField, cellIndex) => {
                inputValueProperty.set!.call(
                    websiteField,
                    typedWebsites[cellIndex],
                );
                websiteField.dispatchEvent(
                    new Event("input", { bubbles: true }),
                );
            });
        });

        const cells = authorDocument.cells as readonly AboutCell.AboutCell[];
        const bios = cells.map((cell) => cell.authorsBio);
        const websites = cells.map((cell) => cell.website);
        Vitest.expect([...bios, ...websites]).toEqual([
            "changed abc",
            "changed def",
            "changed ghi",
            "alice.example.org",
            "bob.example.org",
            "carol.example.org",
        ]);
    });

    Vitest.it(
        "moves the highlight from a markdown cell to a property cell",
        async () => {
            const cellIds = ["first-cell", "second-cell", "third-cell"];
            const textEdits = cellIds.map(
                (cellId) =>
                    document.querySelector(
                        `textarea#${cellId}`,
                    ) as HTMLTextAreaElement,
            );
            const propertyPanes = cellIds.map(
                (cellId) => document.forms.namedItem(cellId) as HTMLFormElement,
            );
            const websiteFields = propertyPanes.map(
                (shownPropertyPane) =>
                    shownPropertyPane.elements.namedItem(
                        "website",
                    ) as HTMLInputElement,
            );
            const edits = [...textEdits, ...websiteFields];

            highlightController.highlightText("def");
            const backgroundsAfterTheFirstHighlight = edits.map(
                (edit) => edit.style.backgroundColor,
            );
            highlightController.highlightText("carol.example");
            const backgroundsAfterTheSecondHighlight = edits.map(
                (edit) => edit.style.backgroundColor,
            );

            Vitest.expect(backgroundsAfterTheFirstHighlight).toEqual([
                "",
                "rgb(255, 243, 205)",
                "",
                "",
                "",
                "",
            ]);
            Vitest.expect(backgroundsAfterTheSecondHighlight).toEqual([
                "",
                "",
                "",
                "",
                "",
                "rgb(255, 243, 205)",
            ]);
        },
    );
});
