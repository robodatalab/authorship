import type * as vscode from "vscode";

import type { Cell } from "authordoc/cells/cell";
import { serialize } from "authordoc/parser";
import { Document } from "authordoc/storydoc";
import {
    applyEverySuggestion,
    type DocumentListener,
} from "../author_file_editor_session";
import { SetAllCellsWebviewCommand } from "./set_all_cells";
import { SetSuggestionsWebviewCommand } from "./set_suggestions";
import { UpdateCellsWebviewCommand } from "./update_cells";

interface TypedCell {
    cellId: string;
    markdown: string;
}

/**
 * We treat the render representation of the edited document as an
 * externally synchronized representation and use the document listener
 * to update it.
 */
export class WebviewRenderStateSynchronizer implements DocumentListener {
    private document = new Document("");
    private typedCell: TypedCell | null = null;

    constructor(private readonly panel: vscode.WebviewPanel) {}

    setTypedCell(cellId: string, markdown: string): void {
        this.typedCell = { cellId, markdown };
    }

    onDocument(documentWithSuggestions: Document): void {
        const document = applyEverySuggestion(documentWithSuggestions);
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
        const typedByTheWebview = (cell: Cell): boolean =>
            typedCell?.cellId === cell.uniqueId &&
            typedCell.markdown === cell.source;
        const cellsWrittenByTheHost = changedCells.filter(
            (cell) => !typedByTheWebview(cell),
        );
        const cellsTypedByTheWebview = changedCells.filter(typedByTheWebview);
        if (changedCells.length > 0) {
            const command = new UpdateCellsWebviewCommand(
                cellsWrittenByTheHost,
                cellsTypedByTheWebview,
            );
            const message = command.serialize();
            void this.panel.webview.postMessage(message);
        }
        const previousSuggestions = serialize([], previousDocument.suggestions);
        const suggestions = serialize([], document.suggestions);
        if (suggestions !== previousSuggestions) {
            this.sendSuggestions();
        }
    }

    sendAllCells(): void {
        const command = new SetAllCellsWebviewCommand(this.document.cells);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
        this.sendSuggestions();
    }

    private sendSuggestions(): void {
        const command = new SetSuggestionsWebviewCommand(
            this.document.suggestions,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

function cellText(cell: Cell): string {
    const cellDocument = Document.fromCells([cell]);
    return cellDocument.text;
}
