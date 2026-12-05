import * as React from "react";
import * as Marked from "marked";
import * as TextWordsIterator from "authordoc/iterators/text_words_iterator";
import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import type * as MarkdownEditorMediator from "./MarkdownEditorMediator";
import * as MarkdownEditorStoryTextHighlight from "./MarkdownEditorStoryTextHighlight";

const MAX_SKIPPED_MARKDOWN_WORDS = 8;

interface MarkdownViewerProps {
    markdown: string;
    highlights: AuthorFileEditorFind.AuthorFileEditorFindHighlight[];
    storyTextHighlights: MarkdownEditorStoryTextHighlight.MarkdownEditorStoryTextHighlight[];
    onTextSelected: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked: (clickedAt: number) => void;
    onDoubleClick: () => void;
    ref?: React.Ref<MarkdownEditorMediator.ComponentWithTextLocation>;
}

export function MarkdownViewer({
    markdown,
    highlights,
    storyTextHighlights,
    onTextSelected,
    onTextClicked,
    onDoubleClick,
    ref,
}: MarkdownViewerProps) {
    const renderedElementRef = React.useRef<HTMLDivElement>(null);
    const latestOnTextSelected = React.useRef(onTextSelected);
    latestOnTextSelected.current = onTextSelected;

    React.useEffect(() => {
        const onSelectionChange = (): void => {
            const renderedElement = renderedElementRef.current;
            const selection = document.getSelection();
            if (!renderedElement || !selection || selection.rangeCount === 0) {
                return;
            }
            const selectedRange = selection.getRangeAt(0);
            if (
                !renderedElement.contains(selectedRange.startContainer) ||
                !renderedElement.contains(selectedRange.endContainer)
            ) {
                return;
            }
            if (selectedRange.collapsed) {
                latestOnTextSelected.current(0, 0);
                return;
            }
            const markdownRange = getMarkdownRangeOfSelection(
                markdown,
                renderedElement,
                selectedRange,
            );
            latestOnTextSelected.current(markdownRange.from, markdownRange.to);
        };
        document.addEventListener("selectionchange", onSelectionChange);
        return () =>
            document.removeEventListener("selectionchange", onSelectionChange);
    }, [markdown]);

    const fencedMarkdown = AuthorFileEditorFind.fenced(markdown, highlights);
    const parsedHtml = Marked.marked.parse(fencedMarkdown, {
        async: false,
        gfm: true,
    });
    const renderedHtml = AuthorFileEditorFind.markedUp(parsedHtml);
    const innerHtml = React.useMemo(
        () => ({ __html: renderedHtml }),
        [renderedHtml],
    );

    React.useImperativeHandle(
        ref,
        () => ({
            locationOfRenderedText: (from, to) => {
                const renderedElement = renderedElementRef.current;
                if (!renderedElement) {
                    return null;
                }
                const renderedRange = createRenderedRange(
                    markdown,
                    renderedElement,
                    from,
                    to,
                );
                if (!renderedRange) {
                    return null;
                }
                const textLocation = getTextLocation(renderedRange);
                return textLocation;
            },
        }),
        [markdown, renderedHtml],
    );

    function onClick(): void {
        const renderedElement = renderedElementRef.current;
        const selection = document.getSelection();
        if (!renderedElement || !selection || selection.rangeCount === 0) {
            return;
        }
        const caretRange = selection.getRangeAt(0);
        if (
            !caretRange.collapsed ||
            !renderedElement.contains(caretRange.startContainer)
        ) {
            return;
        }
        const markdownOffset = getMarkdownOffsetOfCaret(
            markdown,
            renderedElement,
            caretRange,
        );
        if (markdownOffset !== null) {
            onTextClicked(markdownOffset);
        }
    }

    React.useEffect(() => {
        const renderedElement = renderedElementRef.current;
        if (
            !renderedElement ||
            storyTextHighlights.length === 0 ||
            typeof Highlight === "undefined"
        ) {
            return;
        }
        const highlightedRanges = storyTextHighlights.flatMap(
            (storyTextHighlight) => {
                const renderedRange = createRenderedRange(
                    markdown,
                    renderedElement,
                    storyTextHighlight.startCharacterOffsetInCell,
                    storyTextHighlight.endCharacterOffsetInCell,
                );
                if (!renderedRange) {
                    return [];
                }
                const cssHighlight =
                    getOrCreateCssHighlight(storyTextHighlight);
                return [{ cssHighlight, renderedRange }];
            },
        );
        for (const { cssHighlight, renderedRange } of highlightedRanges) {
            cssHighlight.add(renderedRange);
        }
        return () => {
            for (const { cssHighlight, renderedRange } of highlightedRanges) {
                cssHighlight.delete(renderedRange);
            }
        };
    }, [markdown, renderedHtml, storyTextHighlights]);

    return (
        <div
            className="markdown-rendered"
            ref={renderedElementRef}
            onClick={onClick}
            onDoubleClick={onDoubleClick}
            dangerouslySetInnerHTML={innerHtml}
        />
    );
}

function getRenderedTextOffset(
    renderedElement: HTMLElement,
    node: Node,
    offsetInNode: number,
): number {
    const precedingRange = document.createRange();
    precedingRange.setStart(renderedElement, 0);
    precedingRange.setEnd(node, offsetInNode);
    const precedingText = precedingRange.toString();
    return precedingText.length;
}

function normalizeWord(word: string): string {
    const lowercaseWord = word.toLowerCase();
    const normalizedWord = lowercaseWord.replace(/[^\p{L}\p{N}]/gu, "");
    return normalizedWord;
}

function matchRenderedWordsToMarkdownWords(
    renderedWords: TextWordsIterator.TextWord[],
    markdownWords: TextWordsIterator.TextWord[],
): (number | null)[] {
    let nextMarkdownWordIndex = 0;
    return renderedWords.map((renderedWord) => {
        const normalizedRenderedWord = normalizeWord(renderedWord.text);
        const searchEndIndex = Math.min(
            markdownWords.length,
            nextMarkdownWordIndex + MAX_SKIPPED_MARKDOWN_WORDS,
        );
        for (
            let markdownWordIndex = nextMarkdownWordIndex;
            markdownWordIndex < searchEndIndex;
            markdownWordIndex += 1
        ) {
            const normalizedMarkdownWord = normalizeWord(
                markdownWords[markdownWordIndex].text,
            );
            if (normalizedMarkdownWord === normalizedRenderedWord) {
                nextMarkdownWordIndex = markdownWordIndex + 1;
                return markdownWordIndex;
            }
        }
        return null;
    });
}

function getOrCreateCssHighlight(
    storyTextHighlight: MarkdownEditorStoryTextHighlight.MarkdownEditorStoryTextHighlight,
): Highlight {
    const colorIndex =
        storyTextHighlight.highlightColor %
        MarkdownEditorStoryTextHighlight.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES;
    const highlightName = storyTextHighlight.emphasized
        ? `markdown-editor-story-text-highlight-emphasized-${colorIndex}`
        : `markdown-editor-story-text-highlight-${colorIndex}`;
    const existingHighlight = CSS.highlights.get(highlightName);
    if (existingHighlight) {
        return existingHighlight;
    }
    const createdHighlight = new Highlight();
    CSS.highlights.set(highlightName, createdHighlight);
    return createdHighlight;
}

function findTextNodePosition(
    renderedElement: HTMLElement,
    renderedTextOffset: number,
): { node: Node; offset: number } | null {
    const textNodeWalker = document.createTreeWalker(
        renderedElement,
        NodeFilter.SHOW_TEXT,
    );
    let precedingTextLength = 0;
    while (textNodeWalker.nextNode()) {
        const textNode = textNodeWalker.currentNode as Text;
        if (renderedTextOffset <= precedingTextLength + textNode.data.length) {
            return {
                node: textNode,
                offset: renderedTextOffset - precedingTextLength,
            };
        }
        precedingTextLength += textNode.data.length;
    }
    return null;
}

function createRenderedRange(
    markdown: string,
    renderedElement: HTMLElement,
    from: number,
    to: number,
): Range | null {
    const markdownWordsIterator = new TextWordsIterator.TextWordsIterator(
        markdown,
    );
    const markdownWords = Array.from(markdownWordsIterator);
    const renderedWordsIterator = new TextWordsIterator.TextWordsIterator(
        renderedElement.textContent ?? "",
    );
    const renderedWords = Array.from(renderedWordsIterator);
    const markdownWordIndexes = matchRenderedWordsToMarkdownWords(
        renderedWords,
        markdownWords,
    );
    const coveredRenderedWords = renderedWords.filter(
        (_renderedWord, renderedWordIndex) => {
            const markdownWordIndex = markdownWordIndexes[renderedWordIndex];
            return (
                markdownWordIndex !== null &&
                markdownWords[markdownWordIndex].startCharacterOffset < to &&
                from < markdownWords[markdownWordIndex].endCharacterOffset
            );
        },
    );
    if (coveredRenderedWords.length === 0) {
        return null;
    }
    const startPosition = findTextNodePosition(
        renderedElement,
        coveredRenderedWords[0].startCharacterOffset,
    );
    const endPosition = findTextNodePosition(
        renderedElement,
        coveredRenderedWords[coveredRenderedWords.length - 1]
            .endCharacterOffset,
    );
    if (!startPosition || !endPosition) {
        return null;
    }
    const renderedRange = document.createRange();
    renderedRange.setStart(startPosition.node, startPosition.offset);
    renderedRange.setEnd(endPosition.node, endPosition.offset);
    return renderedRange;
}

function getTextLocation(
    renderedRange: Range,
): MarkdownEditorMediator.MarkdownEditorTextOnScreen | null {
    const clientRects = renderedRange.getClientRects();
    const lineRects = [...clientRects];
    const firstLineRect = lineRects[0];
    const lastLineRect = lineRects[lineRects.length - 1];
    if (!firstLineRect || !lastLineRect) {
        return null;
    }
    return {
        startsAt: {
            x: firstLineRect.left,
            top: firstLineRect.top,
            bottom: firstLineRect.bottom,
        },
        endsAt: {
            x: lastLineRect.right,
            top: lastLineRect.top,
            bottom: lastLineRect.bottom,
        },
    };
}

function getMarkdownOffsetOfCaret(
    markdown: string,
    renderedElement: HTMLElement,
    caretRange: Range,
): number | null {
    const caretOffset = getRenderedTextOffset(
        renderedElement,
        caretRange.startContainer,
        caretRange.startOffset,
    );
    const markdownWordsIterator = new TextWordsIterator.TextWordsIterator(
        markdown,
    );
    const markdownWords = Array.from(markdownWordsIterator);
    const renderedWordsIterator = new TextWordsIterator.TextWordsIterator(
        renderedElement.textContent ?? "",
    );
    const renderedWords = Array.from(renderedWordsIterator);
    const markdownWordIndexes = matchRenderedWordsToMarkdownWords(
        renderedWords,
        markdownWords,
    );
    const matchedWords = renderedWords.map(
        (renderedWord, renderedWordIndex) => ({
            renderedWord,
            markdownWordIndex: markdownWordIndexes[renderedWordIndex],
        }),
    );
    const wordsBeforeCaret = matchedWords.filter(
        ({ renderedWord, markdownWordIndex }) =>
            markdownWordIndex !== null &&
            renderedWord.startCharacterOffset <= caretOffset,
    );
    const wordAtCaret = wordsBeforeCaret[wordsBeforeCaret.length - 1];
    if (!wordAtCaret || wordAtCaret.markdownWordIndex === null) {
        return null;
    }
    const markdownWord = markdownWords[wordAtCaret.markdownWordIndex];
    return caretOffset <= wordAtCaret.renderedWord.endCharacterOffset
        ? markdownWord.startCharacterOffset
        : markdownWord.endCharacterOffset + 1;
}

function getMarkdownRangeOfSelection(
    markdown: string,
    renderedElement: HTMLElement,
    selectedRange: Range,
): { from: number; to: number } {
    const selectionStartOffset = getRenderedTextOffset(
        renderedElement,
        selectedRange.startContainer,
        selectedRange.startOffset,
    );
    const selectionEndOffset = getRenderedTextOffset(
        renderedElement,
        selectedRange.endContainer,
        selectedRange.endOffset,
    );
    const markdownWordsIterator = new TextWordsIterator.TextWordsIterator(
        markdown,
    );
    const markdownWords = Array.from(markdownWordsIterator);
    const renderedWordsIterator = new TextWordsIterator.TextWordsIterator(
        renderedElement.textContent ?? "",
    );
    const renderedWords = Array.from(renderedWordsIterator);
    const markdownWordIndexes = matchRenderedWordsToMarkdownWords(
        renderedWords,
        markdownWords,
    );
    const selectedMarkdownWordIndexes = markdownWordIndexes.filter(
        (markdownWordIndex, renderedWordIndex): markdownWordIndex is number =>
            markdownWordIndex !== null &&
            renderedWords[renderedWordIndex].startCharacterOffset <
                selectionEndOffset &&
            selectionStartOffset <
                renderedWords[renderedWordIndex].endCharacterOffset,
    );
    if (selectedMarkdownWordIndexes.length === 0) {
        return { from: 0, to: 0 };
    }
    const firstSelectedWordIndex = Math.min(...selectedMarkdownWordIndexes);
    const lastSelectedWordIndex = Math.max(...selectedMarkdownWordIndexes);
    return {
        from: markdownWords[firstSelectedWordIndex].startCharacterOffset,
        to: markdownWords[lastSelectedWordIndex].endCharacterOffset,
    };
}
