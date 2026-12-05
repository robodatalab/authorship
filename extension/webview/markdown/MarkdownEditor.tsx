import * as React from "react";
import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import "./MarkdownEditor.css";
import * as Highligh from "./MarkdownEditorStoryTextHighlight";
import * as MarkdownInput from "./MarkdownInput";
import * as MarkdownEditorMediator from "./MarkdownEditorMediator";
import * as MarkdownViewer from "./MarkdownViewer";

const NO_STORY_TEXT_HIGHLIGHTS: Highligh.MarkdownEditorStoryTextHighlight[] =
    [];

interface MarkdownEditorProps {
    cellId: string;
    markdown: string;
    timesTheHostWroteIt?: number;
    onMarkdownCommitted: (markdown: string) => void;
    errors?: CheckProse.ProseCheckError[];
    highlights?: AuthorFileEditorFind.AuthorFileEditorFindHighlight[];
    storyTextHighlights?: Highligh.MarkdownEditorStoryTextHighlight[];
    onFixAsked?: (error: CheckProse.ProseCheckError) => void;
    onTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked?: (clickedAt: number) => void;
    children?: (markdown: string) => React.ReactNode;
}

export function MarkdownEditor({
    cellId,
    markdown,
    timesTheHostWroteIt = 0,
    onMarkdownCommitted,
    errors = [],
    highlights = [],
    storyTextHighlights = NO_STORY_TEXT_HIGHLIGHTS,
    onFixAsked = () => undefined,
    onTextSelected,
    onTextClicked,
    children,
}: MarkdownEditorProps) {
    const { isEditing, beginEditing, finishEditing } =
        MarkdownEditorMediator.useMarkdownEditorBeingEdited(cellId);
    const editorsDrawn = MarkdownEditorMediator.useMarkdownEditorsDrawn();
    const [markdownShown, showMarkdown] = React.useState(markdown);

    React.useEffect(() => {
        showMarkdown(markdown);
    }, [timesTheHostWroteIt]);

    const textLocationRef = React.useMemo(
        () => editorsDrawn.createTextLocationRef(cellId),
        [editorsDrawn, cellId],
    );

    if (!isEditing && children) {
        return (
            <div className="markdown-rendered" onDoubleClick={beginEditing}>
                {children(
                    AuthorFileEditorFind.fenced(markdownShown, highlights),
                )}
            </div>
        );
    }

    if (!isEditing) {
        return (
            <MarkdownViewer.MarkdownViewer
                ref={textLocationRef}
                markdown={markdownShown}
                highlights={highlights}
                storyTextHighlights={storyTextHighlights}
                onTextSelected={onTextSelected ?? (() => undefined)}
                onTextClicked={onTextClicked ?? (() => undefined)}
                onDoubleClick={beginEditing}
            />
        );
    }

    return (
        <MarkdownInput.MarkdownInput
            cellId={cellId}
            markdown={markdownShown}
            errors={errors}
            highlights={highlights}
            storyTextHighlights={storyTextHighlights}
            onFixAsked={onFixAsked}
            onTextSelected={onTextSelected ?? (() => undefined)}
            onTextClicked={onTextClicked ?? (() => undefined)}
            onMarkdownChanged={(typed) => {
                showMarkdown(typed);
                onMarkdownCommitted(typed);
            }}
            onFinished={finishEditing}
        />
    );
}
