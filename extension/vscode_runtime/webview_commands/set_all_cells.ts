import type * as WebviewCommand from "./webview_command";
import type * as WebviewRenderState from "./webview_render_state";
import type * as Cell from "authordoc/cells/cell";
import * as Parser from "authordoc/parser";

export const SET_ALL_CELLS = "setAllCells";

export class SetAllCellsWebviewCommand
    implements WebviewCommand.WebviewCommand
{
    constructor(readonly cells: readonly Cell.Cell[]) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): SetAllCellsWebviewCommand {
        const written = serialized.cells as string[];
        const cells = written.flatMap((writtenCell) =>
            Parser.parse(writtenCell),
        );
        const command = new SetAllCellsWebviewCommand(cells);
        return command;
    }

    serialize(): Record<string, unknown> {
        const cells = this.cells.map((cell) => Parser.serialize([cell], []));
        return { type: SET_ALL_CELLS, cells };
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const timesTheHostWroteEachCell = state.incrementCellRevisions(
            this.cells,
        );
        const newState = state.with({
            cells: [...this.cells],
            timesTheHostWroteEachCell,
        });
        return newState;
    }
}
