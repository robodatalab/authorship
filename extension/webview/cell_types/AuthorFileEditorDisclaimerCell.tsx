import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as DisclaimerCell from "authordoc/storydoc/cells/disclaimer_cell";

interface AuthorFileEditorDisclaimerCellProps {
    cell: DisclaimerCell.DisclaimerCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorDisclaimerCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorDisclaimerCellProps) {
    const proseErrors =
        AuthorFileEditorCell.useAuthorFileEditorCellProseErrors();
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={<AuthorFileEditorCell.AuthorFileEditorCellWarning />}
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Disclaimer
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    id={cell.uniqueId}
                    disabled={true}
                    markdown={cell.disclaimerText}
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
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: DisclaimerCell.DISCLAIMER,
    menuLabel: "Disclaimer",
    insertMenuGroup: "secondary",
});
