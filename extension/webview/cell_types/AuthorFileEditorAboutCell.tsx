import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as AboutCell from "authordoc/storydoc/cells/about_cell";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";

interface AuthorFileEditorAboutCellProps {
    cell: AboutCell.AboutCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorAboutCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorAboutCellProps) {
    const proseErrors =
        AuthorFileEditorCell.useAuthorFileEditorCellProseErrors();
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();

    const saidAboutTheAuthor = {
        kdp: cell.kdp,
        website: cell.website,
        substack: cell.substack,
        portrait: cell.portrait,
    };

    function sayAboutTheAuthor(
        changed: Partial<typeof saidAboutTheAuthor>,
    ): void {
        const said = { ...saidAboutTheAuthor, ...changed };
        const about = new AboutCell.AboutCell(
            said.kdp,
            said.website,
            said.substack,
            said.portrait,
            cell.authorsBio,
            cell.getFolded(),
            cell.uniqueId,
        );
        SendRuntimeCommands.replaceTheCell(sendMessagesToVscode, about);
    }

    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "KDP",
            said: cell.kdp,
            placeholder: "https://amazon.com/author/…",
            onSaid: (kdp) => sayAboutTheAuthor({ kdp }),
        },
        {
            label: "Website",
            said: cell.website,
            placeholder: "https://…",
            onSaid: (website) => sayAboutTheAuthor({ website }),
        },
        {
            label: "Substack",
            said: cell.substack,
            placeholder: "https://….substack.com",
            onSaid: (substack) => sayAboutTheAuthor({ substack }),
        },
        {
            label: "Portrait",
            said: cell.portrait,
            placeholder: "author.jpg",
            onSaid: (portrait) => sayAboutTheAuthor({ portrait }),
        },
    ];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={<AuthorFileEditorCell.AuthorFileEditorCellWarning />}
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                About the Author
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
                        markdown={cell.authorsBio}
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
    cellKind: AboutCell.ABOUT,
    menuLabel: "About the Author",
    insertMenuGroup: "secondary",
});
