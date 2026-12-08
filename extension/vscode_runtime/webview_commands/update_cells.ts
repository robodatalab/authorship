import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";

export const UPDATE_CELLS = "updateCells";

export class UpdateCellsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(readonly diff: Diff.AuthorDocDiff) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): UpdateCellsWebviewCommand {
        const serializedDiff = serialized.diff as string;
        const diff = Diff.AuthorDocDiff.deserialize(serializedDiff);
        const command = new UpdateCellsWebviewCommand(diff);
        return command;
    }

    serialize(): Record<string, unknown> {
        const diff = this.diff.serialize();
        return { type: UPDATE_CELLS, diff };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const documentBefore = Storydoc.Document.fromCells(state.cells);
        const updatedDocument = this.diff.apply(documentBefore);
        const cells = [...updatedDocument.cells];
        const changedCells = cells.filter((cell) => {
            const cellBefore = documentBefore.cellWithId(cell.uniqueId);
            const serializedCellBefore = cellBefore
                ? cellBefore.serialize()
                : null;
            const serializedCell = cell.serialize();
            const isChanged = serializedCell !== serializedCellBefore;
            return isChanged;
        });
        const timesTheHostWroteEachCell =
            state.incrementCellRevisions(changedCells);
        const newState = state.with({ cells, timesTheHostWroteEachCell });
        return newState;
    }
}
