import * as ReactBootstrap from "react-bootstrap";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";

interface AuthorFileEditorBlurbCellProps {
    cell: BlurbCell.BlurbCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorBlurbCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorBlurbCellProps) {
    const proseErrors =
        AuthorFileEditorCell.useAuthorFileEditorCellProseErrors();
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();

    return (
        <ReactBootstrap.Card>
            <ReactBootstrap.Card.Header className="d-flex align-items-center gap-2">
                <AuthorFileEditorCell.AuthorFileEditorCellRun />
                <AuthorFileEditorCell.AuthorFileEditorCellWarning />
                Blurb
                <AuthorFileEditorCell.AuthorFileEditorCellActions />
            </ReactBootstrap.Card.Header>
            <ReactBootstrap.Card.Body>
                <MarkdownEditor.MarkdownEditor
                    id={cell.uniqueId}
                    disabled={true}
                    markdown={cell.blurbText}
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
            </ReactBootstrap.Card.Body>
        </ReactBootstrap.Card>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: BlurbCell.BLURB,
    menuLabel: "Blurb",
    insertMenuGroup: "secondary",
});
