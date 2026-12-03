import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "./webview_render_state";
import type * as Cell from "authordoc/storydoc/cell";
import * as Storydoc from "authordoc/storydoc";

export const UPDATE_CELLS = "updateCells";

export class UpdateCellsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(
        readonly cells: readonly Cell.Cell[],
        readonly cellsThePageTyped: readonly Cell.Cell[],
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): UpdateCellsWebviewCommand {
        const written = serialized.cells as string[];
        const cells = written.flatMap((writtenCell) => {
            const writtenDocument = Storydoc.Document.deserialize(writtenCell);
            return writtenDocument.cells;
        });
        const typed = serialized.cellsThePageTyped as string[];
        const cellsThePageTyped = typed.flatMap((typedCell) => {
            const typedDocument = Storydoc.Document.deserialize(typedCell);
            return typedDocument.cells;
        });
        const command = new UpdateCellsWebviewCommand(cells, cellsThePageTyped);
        return command;
    }

    serialize(): Record<string, unknown> {
        const cells = this.cells.map((cell) => cell.serialize());
        const cellsThePageTyped = this.cellsThePageTyped.map((cell) =>
            cell.serialize(),
        );
        return { type: UPDATE_CELLS, cells, cellsThePageTyped };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const timesTheHostWroteEachCell = state.incrementCellRevisions(
            this.cells,
        );
        const cells = state.cells.map(
            (cellBefore) =>
                this.cells.find(
                    (cell) => cell.uniqueId === cellBefore.uniqueId,
                ) ??
                this.cellsThePageTyped.find(
                    (cell) => cell.uniqueId === cellBefore.uniqueId,
                ) ??
                cellBefore,
        );
        const newState = state.with({ cells, timesTheHostWroteEachCell });
        return newState;
    }
}
