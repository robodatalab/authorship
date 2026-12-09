import type { Root } from "react-dom/client";
import { EditorCanvas } from "./author_editor_old/canvas/EditorCanvas";
import type { SendMessagesToVscode } from "../vscode_runtime/runtime_commands/send_runtime_commands";
import { AuthorFileEditorCellRenderer } from "./author_editor_old/AuthorFileEditorCellRenderer";
import { authorDocumentCellTypes } from "../vscode_runtime/runtime_commands/author_document_cell_types";
import { deserializeWebviewCommand } from "../vscode_runtime/webview_commands/webview_command";
import { WebviewRenderState } from "../vscode_runtime/webview_render_state";
import { Document } from "authordoc/storydoc";

export class WebviewCommandExecutor {
    private renderState = new WebviewRenderState();

    constructor(
        private readonly root: Root,
        private readonly sendMessagesToVscode: SendMessagesToVscode,
    ) {
        this.drawTheCanvas(this.renderState);
    }

    executeMessageReceivedFromVscodeRuntime(message: MessageEvent): void {
        const command = deserializeWebviewCommand(message.data);
        const newRenderState = command.integrate(this.renderState);
        this.drawTheCanvas(newRenderState);
        this.renderState = newRenderState;
    }

    private drawTheCanvas(renderState: WebviewRenderState): void {
        const authorDocument = Document.fromCells(renderState.cells);
        const cellRenderer = new AuthorFileEditorCellRenderer(
            this.sendMessagesToVscode,
            authorDocument,
        );
        this.root.render(
            <EditorCanvas
                renderState={renderState}
                cellTypes={authorDocumentCellTypes()}
                sendMessagesToVscode={this.sendMessagesToVscode}
                cellRenderer={cellRenderer}
            />,
        );
    }
}
