import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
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
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();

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
                Blurb
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    cellId={cell.uniqueId}
                    highlights={findHighlights}
                    markdown={cell.blurbText}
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
    cellKind: BlurbCell.BLURB,
    menuLabel: "Blurb",
    insertMenuGroup: "secondary",
});
