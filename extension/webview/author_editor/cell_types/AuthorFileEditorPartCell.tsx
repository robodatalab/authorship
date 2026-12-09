import * as ReactBootstrap from "react-bootstrap";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as PartCell from "authordoc/storydoc/cells/part_cell";

interface AuthorFileEditorPartCellProps {
    cell: PartCell.PartCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorPartCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorPartCellProps) {
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Title",
            said: cell.title,
            onSaid: (title) => {
                const retitled = new PartCell.PartCell(
                    title,
                    cell.partText,
                    cell.getFolded(),
                    cell.uniqueId,
                );
                SendRuntimeCommands.replaceTheCell(
                    sendMessagesToVscode,
                    retitled,
                );
            },
        },
    ];

    return (
        <ReactBootstrap.Card>
            <ReactBootstrap.Card.Header className="d-flex align-items-center gap-2">
                Part
                <span className="text-secondary text-truncate">
                    {cell.title}
                </span>
                <AuthorFileEditorCell.AuthorFileEditorCellActions />
            </ReactBootstrap.Card.Header>
            <ReactBootstrap.Card.Body>
                <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                    fields={fields}
                />
            </ReactBootstrap.Card.Body>
            <ReactBootstrap.Card.Footer>
                <AuthorFileEditorCell.AuthorFileEditorCellWords />
            </ReactBootstrap.Card.Footer>
        </ReactBootstrap.Card>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: PartCell.PART,
    menuLabel: "Part",
    insertMenuGroup: "secondary",
});
