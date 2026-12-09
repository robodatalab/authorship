import * as ReactBootstrap from "react-bootstrap";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as Highlight from "../markdown/Highlight";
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

    return (
        <ReactBootstrap.Card>
            <ReactBootstrap.Card.Header className="d-flex align-items-center gap-2">
                <AuthorFileEditorCell.AuthorFileEditorCellRun />
                Table of Contents
                <AuthorFileEditorCell.AuthorFileEditorCellActions />
            </ReactBootstrap.Card.Header>
            <ReactBootstrap.Card.Body>
                <MarkdownEditor.MarkdownEditor
                    id={cell.uniqueId}
                    disabled={true}
                    markdown={cell.tableOfContentsText}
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
                </MarkdownEditor.MarkdownEditor>
            </ReactBootstrap.Card.Body>
        </ReactBootstrap.Card>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: TableOfContentsCell.TABLE_OF_CONTENTS,
    menuLabel: "Table of Contents",
    insertMenuGroup: "secondary",
});
