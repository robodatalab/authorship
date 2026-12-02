import type * as vscode from "vscode";

import type * as Cell from "authordoc/cells/cell";
import * as Parser from "authordoc/parser";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../author_file_session";
import * as SetAllCells from "./set_all_cells";
import * as SetSuggestions from "./set_suggestions";
import * as UpdateCells from "./update_cells";

interface TypedCell {
    cellId: string;
    markdown: string;
}

/**
 * We treat the render representation of the edited document as an
 * externally synchronized representation and use the document listener
 * to update it.
 */
export class WebviewRenderStateSynchronizer
    implements AuthorFileSession.DocumentListener
{
    private document = new Storydoc.Document("");
    private typedCell: TypedCell | null = null;

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    setTypedCell(cellId: string, markdown: string): void {
        this.typedCell = { cellId, markdown };
    }

    onDocument(documentWithSuggestions: Storydoc.Document): void {
        const document = AuthorFileSession.applyEverySuggestion(
            documentWithSuggestions,
        );
        const previousDocument = this.document;
        const typedCell = this.typedCell;
        this.document = document;
        this.typedCell = null;
        const sameCellsInSameOrder =
            previousDocument.cells.length === document.cells.length &&
            previousDocument.cells.every(
                (cell, index) =>
                    cell.uniqueId === document.cells[index].uniqueId,
            );
        if (!sameCellsInSameOrder) {
            this.sendAllCells();
            return;
        }
        const changedCells = document.cells.filter((cell, index) => {
            const previousCell = previousDocument.cells[index];
            const previousText = cellText(previousCell);
            const text = cellText(cell);
            return text !== previousText;
        });
        const typedByTheWebview = (cell: Cell.Cell): boolean =>
            typedCell?.cellId === cell.uniqueId &&
            typedCell.markdown === cell.source;
        const cellsWrittenByTheHost = changedCells.filter(
            (cell) => !typedByTheWebview(cell),
        );
        const cellsTypedByTheWebview = changedCells.filter(typedByTheWebview);
        if (changedCells.length > 0) {
            const command = new UpdateCells.UpdateCellsWebviewCommand(
                cellsWrittenByTheHost,
                cellsTypedByTheWebview,
            );
            const message = command.serialize();
            void this.panel.webview.postMessage(message);
        }
        const previousSuggestions = Parser.serialize(
            [],
            previousDocument.suggestions,
        );
        const suggestions = Parser.serialize([], document.suggestions);
        if (suggestions !== previousSuggestions) {
            this.sendSuggestions();
        }
    }

    sendAllCells(): void {
        const command = new SetAllCells.SetAllCellsWebviewCommand(
            this.document.cells,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
        this.sendSuggestions();
    }

    private sendSuggestions(): void {
        const command = new SetSuggestions.SetSuggestionsWebviewCommand(
            this.document.suggestions,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

function cellText(cell: Cell.Cell): string {
    const cellDocument = Storydoc.Document.fromCells([cell]);
    return cellDocument.text;
}
