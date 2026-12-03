import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import "./NotesCell.css";

interface AuthorFileEditorNoteCellProps {
    cell: NoteCell.NoteCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorNoteCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorNoteCellProps) {
    const note = noteWithinComment(cell.noteText);
    // A note's prose is the comment it is written inside, so the matches are
    // placed against that and have to be brought back to where the note starts.
    const noteBegins = cell.noteText.indexOf(note);
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights()
            .map((highlight) => ({
                ...highlight,
                at: highlight.at - noteBegins,
                end: highlight.end - noteBegins,
            }))
            .filter(
                (highlight) =>
                    highlight.at >= 0 && highlight.end <= note.length,
            );
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell>
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Note
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    cellId={cell.uniqueId}
                    highlights={findHighlights}
                    markdown={note}
                    timesTheHostWroteIt={timesTheHostWroteIt}
                    onMarkdownCommitted={(editedNote) =>
                        SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                            sendMessagesToVscode,
                            cell.uniqueId,
                            `<!--\n${editedNote}\n-->`,
                        )
                    }
                >
                    {(fencedNote) => (
                        <div className="notes-cell-rendered">
                            {AuthorFileEditorFind.markedText(fencedNote).map(
                                (run, runIndex) =>
                                    run.isMatch ? (
                                        <mark
                                            key={runIndex}
                                            className={
                                                run.isCurrent
                                                    ? "author-file-editor-find-match author-file-editor-find-match-current"
                                                    : "author-file-editor-find-match"
                                            }
                                        >
                                            {run.text}
                                        </mark>
                                    ) : (
                                        run.text
                                    ),
                            )}
                        </div>
                    )}
                </MarkdownEditor.MarkdownEditor>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

function noteWithinComment(source: string): string {
    const opened = source.indexOf("<!--");
    if (opened < 0) {
        return source;
    }
    const closed = source.lastIndexOf("-->");
    const inside =
        closed > opened
            ? source.slice(opened + 4, closed)
            : source.slice(opened + 4);
    return inside.replace(/^\n+/, "").replace(/\n+$/, "");
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: NoteCell.NOTE,
    menuLabel: "Note",
    insertMenuGroup: "primary",
});
