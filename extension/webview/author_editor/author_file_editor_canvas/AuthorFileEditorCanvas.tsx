import type { ReactNode } from "react";
import { AuthorFileEditorSelectionFence } from "../AuthorFileEditorSelectionFence";
import type { AuthorDocumentCellType } from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type { WebviewRenderState } from "../../../vscode_runtime/webview_commands/webview_render_state";
import type { CellVisitor } from "authordoc/cells/cell_visitor";
import { AuthorFileEditorPanes } from "./AuthorFileEditorPanes";
import type { SendMessagesToVscode } from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import "./AuthorFileEditorCanvas.css";

export interface AuthorFileEditorCanvasProps {
    renderState: WebviewRenderState;
    cellTypes: AuthorDocumentCellType[];
    sendMessagesToVscode: SendMessagesToVscode;
    cellRenderer: CellVisitor<ReactNode>;
}

export function AuthorFileEditorCanvas(props: AuthorFileEditorCanvasProps) {
    return (
        <AuthorFileEditorSelectionFence>
            <AuthorFileEditorPanes {...props} />
        </AuthorFileEditorSelectionFence>
    );
}
