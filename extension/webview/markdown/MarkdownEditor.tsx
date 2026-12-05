import * as React from "react";
import * as Marked from "marked";
import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import * as TextWordsIterator from "authordoc/iterators/text_words_iterator";
import "./MarkdownEditor.css";
import * as Highligh from "./MarkdownEditorStoryTextHighlight";
import * as Editor from "./MonacoMarkdownEditor";
import * as MarkdownEditorMediator from "./MarkdownEditorMediator";

const MARKDOWN_WORDS_A_RENDERED_WORD_MAY_SKIP = 8;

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
    const renderedMarkdown = React.useRef<HTMLDivElement>(null);
    const textSelectedNow = React.useRef(onTextSelected);
    textSelectedNow.current = onTextSelected;

    React.useEffect(() => {
        showMarkdown(markdown);
    }, [timesTheHostWroteIt]);

    React.useEffect(() => {
        if (isEditing || children || !textSelectedNow.current) {
            return;
        }
        const selectionChanged = (): void => {
            const rendered = renderedMarkdown.current;
            const selection = document.getSelection();
            if (!rendered || !selection || selection.rangeCount === 0) {
                return;
            }
            const selected = selection.getRangeAt(0);
            if (
                !rendered.contains(selected.startContainer) ||
                !rendered.contains(selected.endContainer)
            ) {
                return;
            }
            if (selected.collapsed) {
                textSelectedNow.current?.(0, 0);
                return;
            }
            const inTheMarkdown = whereTheRenderedSelectionStandsInTheMarkdown(
                markdownShown,
                rendered,
                selected,
            );
            textSelectedNow.current?.(inTheMarkdown.from, inTheMarkdown.to);
        };
        document.addEventListener("selectionchange", selectionChanged);
        return () =>
            document.removeEventListener("selectionchange", selectionChanged);
    }, [isEditing, children, markdownShown]);

    const renderedHtml =
        isEditing || children
            ? ""
            : AuthorFileEditorFind.markedUp(
                  Marked.marked.parse(
                      AuthorFileEditorFind.fenced(markdownShown, highlights),
                      {
                          async: false,
                          gfm: true,
                      },
                  ),
              );
    const renderedHtmlThatKeepsTheSelection = React.useMemo(
        () => ({ __html: renderedHtml }),
        [renderedHtml],
    );

    const textLocationRef = React.useMemo(
        () => editorsDrawn.createTextLocationRef(cellId),
        [editorsDrawn, cellId],
    );
    React.useImperativeHandle(
        isEditing || children ? null : textLocationRef,
        () => ({
            locationOfRenderedText: (from, to) => {
                const rendered = renderedMarkdown.current;
                if (!rendered) {
                    return null;
                }
                const range = renderedRangeOfTheMarkdown(
                    markdownShown,
                    rendered,
                    from,
                    to,
                );
                if (!range) {
                    return null;
                }
                const textOnScreen = textOnScreenOf(range);
                return textOnScreen;
            },
        }),
        [markdownShown, renderedHtml],
    );

    function theAuthorClickedTheRenderedText(): void {
        const rendered = renderedMarkdown.current;
        const selection = document.getSelection();
        if (
            !onTextClicked ||
            !rendered ||
            !selection ||
            selection.rangeCount === 0
        ) {
            return;
        }
        const clicked = selection.getRangeAt(0);
        if (!clicked.collapsed || !rendered.contains(clicked.startContainer)) {
            return;
        }
        const clickedAt = whereTheRenderedCaretStandsInTheMarkdown(
            markdownShown,
            rendered,
            clicked,
        );
        if (clickedAt !== null) {
            onTextClicked(clickedAt);
        }
    }

    React.useEffect(() => {
        const rendered = renderedMarkdown.current;
        if (
            isEditing ||
            children ||
            !rendered ||
            storyTextHighlights.length === 0 ||
            typeof Highlight === "undefined"
        ) {
            return;
        }
        const drawn = storyTextHighlights.flatMap((highlighted) => {
            const range = renderedRangeOfTheMarkdown(
                markdownShown,
                rendered,
                highlighted.startCharacterOffsetInCell,
                highlighted.endCharacterOffsetInCell,
            );
            return range
                ? [
                      {
                          highlight: storyTextHighlightOf(highlighted),
                          range,
                      },
                  ]
                : [];
        });
        for (const { highlight, range } of drawn) {
            highlight.add(range);
        }
        return () => {
            for (const { highlight, range } of drawn) {
                highlight.delete(range);
            }
        };
    }, [isEditing, children, markdownShown, renderedHtml, storyTextHighlights]);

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
            <div
                className="markdown-rendered"
                ref={renderedMarkdown}
                onClick={theAuthorClickedTheRenderedText}
                onDoubleClick={beginEditing}
                dangerouslySetInnerHTML={renderedHtmlThatKeepsTheSelection}
            />
        );
    }

    return (
        <Editor.MonacoMarkdownEditor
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

function renderedCharactersBefore(
    rendered: HTMLElement,
    node: Node,
    offset: number,
): number {
    const before = document.createRange();
    before.setStart(rendered, 0);
    before.setEnd(node, offset);
    return before.toString().length;
}

function lettersAndDigitsOf(word: string): string {
    return word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function markdownWordOfEachRenderedWord(
    renderedWords: TextWordsIterator.TextWord[],
    markdownWords: TextWordsIterator.TextWord[],
): (number | null)[] {
    let nextMarkdownWord = 0;
    return renderedWords.map((renderedWord) => {
        const wanted = lettersAndDigitsOf(renderedWord.text);
        const lookedAsFarAs = Math.min(
            markdownWords.length,
            nextMarkdownWord + MARKDOWN_WORDS_A_RENDERED_WORD_MAY_SKIP,
        );
        for (
            let looked = nextMarkdownWord;
            looked < lookedAsFarAs;
            looked += 1
        ) {
            if (lettersAndDigitsOf(markdownWords[looked].text) === wanted) {
                nextMarkdownWord = looked + 1;
                return looked;
            }
        }
        return null;
    });
}

function storyTextHighlightOf(
    highlighted: Highligh.MarkdownEditorStoryTextHighlight,
): Highlight {
    const color =
        highlighted.highlightColor %
        Highligh.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES;
    const highlightName = highlighted.emphasized
        ? `markdown-editor-story-text-highlight-emphasized-${color}`
        : `markdown-editor-story-text-highlight-${color}`;
    const registered = CSS.highlights.get(highlightName);
    if (registered) {
        return registered;
    }
    const highlight = new Highlight();
    CSS.highlights.set(highlightName, highlight);
    return highlight;
}

function renderedPositionOf(
    rendered: HTMLElement,
    renderedOffset: number,
): { node: Node; offset: number } | null {
    const walking = document.createTreeWalker(rendered, NodeFilter.SHOW_TEXT);
    let charactersPassed = 0;
    while (walking.nextNode()) {
        const text = walking.currentNode as Text;
        if (renderedOffset <= charactersPassed + text.data.length) {
            return { node: text, offset: renderedOffset - charactersPassed };
        }
        charactersPassed += text.data.length;
    }
    return null;
}

function renderedRangeOfTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    from: number,
    to: number,
): Range | null {
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const renderedWordsCovered = renderedWords.filter(
        (_renderedWord, renderedWordIndex) => {
            const markdownWord = markdownWordOfEach[renderedWordIndex];
            return (
                markdownWord !== null &&
                markdownWords[markdownWord].startCharacterOffset < to &&
                from < markdownWords[markdownWord].endCharacterOffset
            );
        },
    );
    if (renderedWordsCovered.length === 0) {
        return null;
    }
    const startsAt = renderedPositionOf(
        rendered,
        renderedWordsCovered[0].startCharacterOffset,
    );
    const endsAt = renderedPositionOf(
        rendered,
        renderedWordsCovered[renderedWordsCovered.length - 1]
            .endCharacterOffset,
    );
    if (!startsAt || !endsAt) {
        return null;
    }
    const range = document.createRange();
    range.setStart(startsAt.node, startsAt.offset);
    range.setEnd(endsAt.node, endsAt.offset);
    return range;
}

function textOnScreenOf(
    range: Range,
): MarkdownEditorMediator.MarkdownEditorTextOnScreen | null {
    const linesDrawn = [...range.getClientRects()];
    const firstLine = linesDrawn[0];
    const lastLine = linesDrawn[linesDrawn.length - 1];
    if (!firstLine || !lastLine) {
        return null;
    }
    return {
        startsAt: {
            x: firstLine.left,
            top: firstLine.top,
            bottom: firstLine.bottom,
        },
        endsAt: {
            x: lastLine.right,
            top: lastLine.top,
            bottom: lastLine.bottom,
        },
    };
}

function whereTheRenderedCaretStandsInTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    caret: Range,
): number | null {
    const caretAt = renderedCharactersBefore(
        rendered,
        caret.startContainer,
        caret.startOffset,
    );
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const wordsUpToTheCaret = renderedWords
        .map((renderedWord, renderedWordIndex) => ({
            renderedWord,
            markdownWord: markdownWordOfEach[renderedWordIndex],
        }))
        .filter(
            ({ renderedWord, markdownWord }) =>
                markdownWord !== null &&
                renderedWord.startCharacterOffset <= caretAt,
        );
    const wordAtTheCaret = wordsUpToTheCaret[wordsUpToTheCaret.length - 1];
    if (!wordAtTheCaret || wordAtTheCaret.markdownWord === null) {
        return null;
    }
    const markdownWord = markdownWords[wordAtTheCaret.markdownWord];
    return caretAt <= wordAtTheCaret.renderedWord.endCharacterOffset
        ? markdownWord.startCharacterOffset
        : markdownWord.endCharacterOffset + 1;
}

function whereTheRenderedSelectionStandsInTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    selected: Range,
): { from: number; to: number } {
    const selectedFrom = renderedCharactersBefore(
        rendered,
        selected.startContainer,
        selected.startOffset,
    );
    const selectedTo = renderedCharactersBefore(
        rendered,
        selected.endContainer,
        selected.endOffset,
    );
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const markdownWordsSelected = renderedWords
        .map((renderedWord, renderedWordIndex) => ({
            renderedWord,
            markdownWord: markdownWordOfEach[renderedWordIndex],
        }))
        .filter(
            ({ renderedWord, markdownWord }) =>
                markdownWord !== null &&
                renderedWord.startCharacterOffset < selectedTo &&
                selectedFrom < renderedWord.endCharacterOffset,
        )
        .map(({ markdownWord }) => markdownWord as number);
    if (markdownWordsSelected.length === 0) {
        return { from: 0, to: 0 };
    }
    return {
        from: markdownWords[Math.min(...markdownWordsSelected)]
            .startCharacterOffset,
        to: markdownWords[Math.max(...markdownWordsSelected)]
            .endCharacterOffset,
    };
}
