import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";

interface AuthorFileEditorMarkdownCellProps {
    cell: MarkdownCell.MarkdownCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorMarkdownCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorMarkdownCellProps) {
    const proseErrors =
        AuthorFileEditorCell.useAuthorFileEditorCellProseErrors();
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();
    const storyTextSelected =
        AuthorFileEditorCell.useAuthorFileEditorCellStoryTextSelected();
    const storyTextClicked =
        AuthorFileEditorCell.useAuthorFileEditorCellStoryTextClicked();
    const storyTextHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellStoryTextHighlights();
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={<AuthorFileEditorCell.AuthorFileEditorCellWarning />}
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Markdown
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    cellId={cell.uniqueId}
                    highlights={findHighlights}
                    storyTextHighlights={storyTextHighlights}
                    onTextSelected={storyTextSelected}
                    onTextClicked={storyTextClicked}
                    markdown={cell.markdownText}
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
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: MarkdownCell.MARKDOWN,
    menuLabel: "Markdown",
    insertMenuGroup: "primary",
});
