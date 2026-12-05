import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";

interface AuthorFileEditorTableOfContentsCellProps {
    cell: TableOfContentsCell.TableOfContentsCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorTableOfContentsCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorTableOfContentsCellProps) {
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={<AuthorFileEditorCell.AuthorFileEditorCellRun />}
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Table of Contents
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    cellId={cell.uniqueId}
                    highlights={findHighlights}
                    markdown={cell.tableOfContentsText}
                    timesTheHostWroteIt={timesTheHostWroteIt}
                    onMarkdownCommitted={(markdown) =>
                        SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                            sendMessagesToVscode,
                            cell.uniqueId,
                            markdown,
                        )
                    }
                />
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: TableOfContentsCell.TABLE_OF_CONTENTS,
    menuLabel: "Table of Contents",
    insertMenuGroup: "secondary",
});
