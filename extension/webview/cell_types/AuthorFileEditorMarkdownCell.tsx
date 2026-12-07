import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as MarkdownEditorStoryTextHighlight from "../markdown/MarkdownEditorStoryTextHighlight";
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
        AuthorFileEditorCell.useAuthorFileEditorCellStoryTextHighlights() ?? [];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            sidebar={<AuthorFileEditorCell.AuthorFileEditorCellWarning />}
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Markdown
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <MarkdownEditor.MarkdownEditor
                    id={cell.uniqueId}
                    disabled={true}
                    markdown={cell.markdownText}
                    onTextSelected={storyTextSelected}
                    onTextClicked={storyTextClicked}
                    onChanged={(markdown) =>
                        SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                            sendMessagesToVscode,
                            cell.uniqueId,
                            markdown,
                        )
                    }
                >
                    {storyTextHighlights.map((storyTextHighlight) => (
                        <Highlight.Highlight
                            key={`story-text:${storyTextHighlight.startCharacterOffsetInCell}:${storyTextHighlight.endCharacterOffsetInCell}:${storyTextHighlight.highlightColor}`}
                            from={storyTextHighlight.startCharacterOffsetInCell}
                            to={storyTextHighlight.endCharacterOffsetInCell}
                            className={
                                storyTextHighlight.emphasized
                                    ? `markdown-editor-story-text-highlight-${storyTextHighlight.highlightColor % MarkdownEditorStoryTextHighlight.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES} markdown-editor-story-text-highlight-emphasized`
                                    : `markdown-editor-story-text-highlight-${storyTextHighlight.highlightColor % MarkdownEditorStoryTextHighlight.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES} markdown-editor-story-text-highlight`
                            }
                        />
                    ))}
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
    cellKind: MarkdownCell.MARKDOWN,
    menuLabel: "Markdown",
    insertMenuGroup: "primary",
});
