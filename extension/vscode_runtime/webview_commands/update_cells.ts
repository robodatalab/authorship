import * as CommandSerialization from "../command_serialization";
import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "../webview_render_state";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";

@CommandSerialization.registerCommand
export class UpdateCellsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    private readonly diffText: string;

    constructor(diff: Diff.AuthorDocDiff) {
        this.diffText = diff.serialize();
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const documentBefore = Storydoc.Document.fromCells(state.cells);
        const diff = Diff.AuthorDocDiff.deserialize(this.diffText);
        const updatedDocument = diff.apply(documentBefore);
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
