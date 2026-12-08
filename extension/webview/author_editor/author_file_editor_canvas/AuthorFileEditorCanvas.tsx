import type * as React from "react";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type * as WebviewRenderState from "../../../vscode_runtime/webview_render_state";
import type * as Cell from "authordoc/storydoc/cell";
import * as MultiEditorRenderTextLocator from "../../markdown/MultiEditorRenderTextLocator";
import * as SingleActiveMarkdownEditorController from "../../markdown/SingleActiveMarkdownEditorController";
import * as AuthorFileEditorCanvasLayout from "./AuthorFileEditorCanvasLayout";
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
            <SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
                <MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
                    <AuthorFileEditorCanvasLayout.AuthorFileEditorCanvasLayout
                        {...props}
                    />
                </MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
            </SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
        </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
    );
}
