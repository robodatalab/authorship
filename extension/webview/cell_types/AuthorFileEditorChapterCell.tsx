import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as ChapterCell from "authordoc/cells/chapter_cell";

interface AuthorFileEditorChapterCellProps {
    cell: ChapterCell.ChapterCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorChapterCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorChapterCellProps) {
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Title",
            said: cell.title,
            onSaid: (title) => {
                const retitled = new ChapterCell.ChapterCell(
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
                Chapter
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
    cellKind: ChapterCell.CHAPTER,
    menuLabel: "Chapter",
    insertMenuGroup: "primary",
});
