import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";

interface AuthorFileEditorPlaceCellProps {
    cell: PlaceCell.PlaceCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorPlaceCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorPlaceCellProps) {
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Name",
            said: cell.title,
            onSaid: (title) => {
                const renamed = new PlaceCell.PlaceCell(
                    title,
                    cell.description,
                    cell.getFolded(),
                    cell.uniqueId,
                    cell.parentId,
                );
                SendRuntimeCommands.replaceTheCell(
                    sendMessagesToVscode,
                    renamed,
                );
            },
        },
    ];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell>
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Place
                <AuthorFileEditorCell.AuthorFileEditorCellHeaderTitle
                    title={cell.title}
                />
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
                        markdown={cell.description}
                        onChanged={(description) =>
                            SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                                sendMessagesToVscode,
                                cell.uniqueId,
                                description,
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
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: PlaceCell.PLACE,
    menuLabel: "Place",
    insertMenuGroup: "primary",
});
