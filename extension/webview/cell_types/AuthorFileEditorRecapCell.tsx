import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";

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
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Documents",
            said: cell.documents,
            placeholder: "parts/part_1.author, parts/part_2.author",
            onSaid: (documents) => {
                const recap = new RecapCell.RecapCell(
                    documents,
                    cell.recapText,
                    cell.getFolded(),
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
                        id={cell.uniqueId}
                        disabled={true}
                        markdown={cell.recapText}
                        onChanged={(markdown) =>
                            SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                                sendMessagesToVscode,
                                cell.uniqueId,
                                markdown,
                            )
                        }
                    >
                        {findHighlights.map((findHighlight) => (
                            <Highlight.Highlight
                                key={`find:${findHighlight.at}:${findHighlight.end}`}
                                from={findHighlight.at}
                                to={findHighlight.end}
                                className={
                                    findHighlight.isCurrent
                                        ? "author-file-editor-find-match author-file-editor-find-match-current"
                                        : "author-file-editor-find-match"
                                }
                            />
                        ))}
                        {proseErrors.map((proseError) => (
                            <Highlight.Highlight
                                key={`prose-error:${proseError.startCharacterOffsetInCell}:${proseError.endCharacterOffsetInCell}`}
                                from={proseError.startCharacterOffsetInCell}
                                to={proseError.endCharacterOffsetInCell}
                                className={`markdown-editor-mark markdown-editor-mark-${proseError.isAnErrorOf}`}
                            />
                        ))}
                    </MarkdownEditor.MarkdownEditor>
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
