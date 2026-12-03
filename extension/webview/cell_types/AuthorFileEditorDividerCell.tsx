import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as DividerCell from "authordoc/storydoc/cells/divider_cell";
import "./DividerCell.css";

export function AuthorFileEditorDividerCell() {
    return (
        <section className="divider-cell">
            <AuthorFileEditorCell.AuthorFileEditorCellActions />
            <i className="codicon codicon-fold divider-cell-mark" />
            <span className="divider-cell-label">Divider</span>
            <i className="codicon codicon-fold divider-cell-mark" />
        </section>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: DividerCell.DIVIDER,
    menuLabel: "Divider",
    insertMenuGroup: "secondary",
});
