import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as PartCell from "authordoc/cells/part_cell";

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
                    cell.source,
                    cell.folded,
                    cell.at,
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
        <AuthorFileEditorCell.AuthorFileEditorCell>
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Part
                <AuthorFileEditorCell.AuthorFileEditorCellHeaderTitle
                    title={cell.title}
                />
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                    fields={fields}
                />
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter>
                <AuthorFileEditorCell.AuthorFileEditorCellWords />
            </AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: PartCell.PART,
    menuLabel: "Part",
    insertMenuGroup: "secondary",
});
