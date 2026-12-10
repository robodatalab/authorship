import * as ReactBootstrap from "react-bootstrap";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as DividerCell from "authordoc/storydoc/cells/divider_cell";

export function AuthorFileEditorDividerCell() {
    return (
        <ReactBootstrap.Card>
            <ReactBootstrap.Card.Header className="d-flex align-items-center gap-2">
                <i className="codicon codicon-fold" />
                Divider
                <AuthorFileEditorCell.AuthorFileEditorCellActions />
            </ReactBootstrap.Card.Header>
        </ReactBootstrap.Card>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: DividerCell.DIVIDER,
    menuLabel: "Divider",
    insertMenuGroup: "secondary",
});
