import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as RecapCell from "authordoc/cells/recap_cell";

interface AuthorFileEditorRecapCellProps {
    cell: RecapCell.RecapCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorRecapCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorRecapCellProps) {
    const proseErrors =
        AuthorFileEditorCell.useAuthorFileEditorCellProseErrors();
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Documents",
            said: cell.documents,
            placeholder: "parts/part_1.author, parts/part_2.author",
            onSaid: (documents) => {
                const recap = new RecapCell.RecapCell(
                    documents,
                    cell.source,
                    cell.folded,
                    cell.at,
                    cell.uniqueId,
                );
                SendRuntimeCommands.replaceTheCell(sendMessagesToVscode, recap);
            },
        },
    ];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={
                <>
                    <AuthorFileEditorCell.AuthorFileEditorCellRun />
                    <AuthorFileEditorCell.AuthorFileEditorCellWarning />
                </>
            }
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                The Story So Far
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                        fields={fields}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <MarkdownEditor.MarkdownEditor
                        cellId={cell.uniqueId}
                        highlights={findHighlights}
                        markdown={cell.source}
                        timesTheHostWroteIt={timesTheHostWroteIt}
                        errors={proseErrors}
                        onFixAsked={(proseError) =>
                            SendRuntimeCommands.invokeAuthorDocumentCommand(
                                sendMessagesToVscode,
                                "fixProse",
                                {
                                    ...proseError,
                                },
                            )
                        }
                        onMarkdownCommitted={(markdown) =>
                            SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                                sendMessagesToVscode,
                                cell.uniqueId,
                                markdown,
                            )
                        }
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: RecapCell.RECAP,
    menuLabel: "The Story So Far",
    insertMenuGroup: "secondary",
});
