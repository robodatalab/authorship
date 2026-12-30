import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as WebviewCommand from "../../messaging/old_mechanism/webview_command";
import type * as WebviewRenderState from "../../webview/webview_render_state";
import type * as Cell from "authordoc/storydoc/cell";
import * as Storydoc from "authordoc/storydoc";

@CommandSerialization.registerCommand
export class SetAllCellsWebviewCommand implements WebviewCommand.WebviewCommand<WebviewRenderState.WebviewRenderState> {
    private readonly cellTexts: string[];

    constructor(cells: readonly Cell.Cell[]) {
        this.cellTexts = cells.map((cell) => cell.serialize());
    }

    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState {
        const cells = this.cellTexts.flatMap((cellText) => {
            const cellDocument = Storydoc.Document.deserialize(cellText);
            return cellDocument.cells;
        });
        const document = state.document.modifyDocument((story) => {
            story.setCells(cells);
            return story;
        });
        const newState = state.with({ document });
        return newState;
    }
}
