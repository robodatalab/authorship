import * as React from "react";
import * as Marked from "marked";
import * as TextWordsIterator from "authordoc/iterators/text_words_iterator";
import type * as MarkdownEditor from "./MarkdownEditor";

const MAX_SKIPPED_MARKDOWN_WORDS = 8;

interface MarkdownViewerProps {
    id?: string;
    children: string;
    onTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked?: (clickedFrom: number, clickedTo: number) => void;
    onDoubleClick?: () => void;
    ref?: React.Ref<MarkdownEditor.IRenderableText>;
}

export function MarkdownViewer({
    id,
    children: markdown,
    onTextSelected = () => undefined,
    onTextClicked = () => undefined,
    onDoubleClick = () => undefined,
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

    const renderedHtml = Marked.marked.parse(markdown, {
        async: false,
        gfm: true,
    });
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
            rectanglesOfRenderedText: (from, to) => {
                const renderedElement = renderedElementRef.current;
                if (!renderedElement) {
                    return [];
                }
                const renderedRange = createRenderedRange(
                    markdown,
                    renderedElement,
                    from,
                    to,
                );
                if (!renderedRange) {
                    return [];
                }
                const textRectangles = getTextRectangles(
                    renderedElement,
                    renderedRange,
                );
                return textRectangles;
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
        const clickedWord = getMarkdownWordAtCaret(
            markdown,
            renderedElement,
            caretRange,
        );
        if (clickedWord !== null) {
            onTextClicked(clickedWord.from, clickedWord.to);
        }
    }

    return (
        <div
            id={id}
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
    const coveredWords = renderedWords.flatMap(
        (renderedWord, renderedWordIndex) => {
            const markdownWordIndex = markdownWordIndexes[renderedWordIndex];
            if (markdownWordIndex === null) {
                return [];
            }
            const markdownWord = markdownWords[markdownWordIndex];
            if (
                markdownWord.startCharacterOffset >= to ||
                from >= markdownWord.endCharacterOffset
            ) {
                return [];
            }
            return [{ renderedWord, markdownWord }];
        },
    );
    if (coveredWords.length === 0) {
        return null;
    }
    const firstCoveredWord = coveredWords[0];
    const lastCoveredWord = coveredWords[coveredWords.length - 1];
    const renderedStartOffset = getRenderedTextOffsetInWord(
        firstCoveredWord.renderedWord,
        firstCoveredWord.markdownWord,
        from,
    );
    const renderedEndOffset = getRenderedTextOffsetInWord(
        lastCoveredWord.renderedWord,
        lastCoveredWord.markdownWord,
        to,
    );
    if (renderedEndOffset <= renderedStartOffset) {
        return null;
    }
    const startPosition = findTextNodePosition(
        renderedElement,
        renderedStartOffset,
    );
    const endPosition = findTextNodePosition(
        renderedElement,
        renderedEndOffset,
    );
    if (!startPosition || !endPosition) {
        return null;
    }
    const renderedRange = document.createRange();
    renderedRange.setStart(startPosition.node, startPosition.offset);
    renderedRange.setEnd(endPosition.node, endPosition.offset);
    return renderedRange;
}

function getRenderedTextOffsetInWord(
    renderedWord: TextWordsIterator.TextWord,
    markdownWord: TextWordsIterator.TextWord,
    markdownOffset: number,
): number {
    const renderedTextIndexInMarkdownWord = markdownWord.text.indexOf(
        renderedWord.text,
    );
    const syntaxLengthBeforeRenderedText = Math.max(
        renderedTextIndexInMarkdownWord,
        0,
    );
    const offsetInRenderedWord =
        markdownOffset -
        markdownWord.startCharacterOffset -
        syntaxLengthBeforeRenderedText;
    const offsetPastWordStart = Math.max(offsetInRenderedWord, 0);
    const offsetWithinWord = Math.min(
        offsetPastWordStart,
        renderedWord.text.length,
    );
    return renderedWord.startCharacterOffset + offsetWithinWord;
}

function getTextRectangles(
    renderedElement: HTMLElement,
    renderedRange: Range,
): MarkdownEditor.MarkdownEditorTextRectangle[] {
    const textNodeWalker = document.createTreeWalker(
        renderedElement,
        NodeFilter.SHOW_TEXT,
    );
    const textRectangles: MarkdownEditor.MarkdownEditorTextRectangle[] = [];
    while (textNodeWalker.nextNode()) {
        const textNode = textNodeWalker.currentNode as Text;
        if (!renderedRange.intersectsNode(textNode)) {
            continue;
        }
        const startOffset =
            textNode === renderedRange.startContainer
                ? renderedRange.startOffset
                : 0;
        const endOffset =
            textNode === renderedRange.endContainer
                ? renderedRange.endOffset
                : textNode.data.length;
        if (startOffset === endOffset) {
            continue;
        }
        const textNodeRange = document.createRange();
        textNodeRange.setStart(textNode, startOffset);
        textNodeRange.setEnd(textNode, endOffset);
        const lineRects = textNodeRange.getClientRects();
        for (const lineRect of lineRects) {
            textRectangles.push({
                left: lineRect.left,
                top: lineRect.top,
                right: lineRect.right,
                bottom: lineRect.bottom,
            });
        }
    }
    return textRectangles;
}

function getTextLocation(
    renderedRange: Range,
): MarkdownEditor.MarkdownEditorTextOnScreen | null {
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

function getMarkdownWordAtCaret(
    markdown: string,
    renderedElement: HTMLElement,
    caretRange: Range,
): { from: number; to: number } | null {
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
    if (caretOffset > wordAtCaret.renderedWord.endCharacterOffset) {
        return null;
    }
    const markdownWord = markdownWords[wordAtCaret.markdownWordIndex];
    return {
        from: markdownWord.startCharacterOffset,
        to: markdownWord.endCharacterOffset,
    };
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
