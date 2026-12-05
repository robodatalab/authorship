import type * as React from "react";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type * as WebviewRenderState from "../../../vscode_runtime/webview_commands/webview_render_state";
import type * as Cell from "authordoc/storydoc/cell";
import * as AuthorFileEditorPanes from "./AuthorFileEditorPanes";
import type * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import "./AuthorFileEditorCanvas.css";

export interface CellRenderer {
    render(cell: Cell.Cell): React.ReactNode;
}

export interface AuthorFileEditorCanvasProps {
    renderState: WebviewRenderState.WebviewRenderState;
    cellTypes: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    cellRenderer: CellRenderer;
}

export function AuthorFileEditorCanvas(props: AuthorFileEditorCanvasProps) {
    return (
        <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
            <AuthorFileEditorPanes.AuthorFileEditorPanes {...props} />
        </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
    );
}
