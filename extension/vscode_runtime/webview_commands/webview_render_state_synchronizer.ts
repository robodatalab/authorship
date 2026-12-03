import type * as vscode from "vscode";

import type * as Cell from "authordoc/storydoc/cell";
import * as Parser from "authordoc/storydoc/parser";
import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as SetAllCells from "./set_all_cells";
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
    private document = new Storydoc.Document([]);
    private typedCell: TypedCell | null = null;

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    setTypedCell(cellId: string, markdown: string): void {
        this.typedCell = { cellId, markdown };
    }

    onDocument(document: Storydoc.Document): void {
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
            const previousText = previousCell.serialize();
            const text = cell.serialize();
            return text !== previousText;
        });
        const typedByTheWebview = (cell: Cell.Cell): boolean => {
            const cellText = cell.serialize();
            const markdown = Parser.deserializeSource(cellText);
            return (
                typedCell?.cellId === cell.uniqueId &&
                typedCell.markdown === markdown
            );
        };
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
    }

    sendAllCells(): void {
        const command = new SetAllCells.SetAllCellsWebviewCommand(
            this.document.cells,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
