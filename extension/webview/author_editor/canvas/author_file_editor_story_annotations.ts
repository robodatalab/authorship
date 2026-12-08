import * as React from "react";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import type * as MarkdownEditorStoryTextHighlight from "../../markdown/MarkdownEditorStoryTextHighlight";
import * as StoryAnnotationsIterator from "authordoc/iterators/story_annotations_iterator";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import type * as Storydoc from "authordoc/storydoc";

export function useAuthorFileEditorStoryAnnotationsShown(
    authorDocument: Storydoc.Document,
) {
    const { storyAnnotationsSelected } =
        AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const storyWords = React.useMemo(
        () => new StoryWordsIterator.StoryWordsIterator(authorDocument),
        [authorDocument],
    );
    const storyAnnotationsShown = React.useMemo(
        () =>
            AuthorFileEditorSelectionFence.STORY_ANNOTATION_KINDS.map(
                (cellKind) => {
                    const storyAnnotations =
                        new StoryAnnotationsIterator.StoryAnnotationsIterator(
                            authorDocument,
                            cellKind,
                        );
                    const annotations = Array.from(storyAnnotations);
                    const selected =
                        storyAnnotationsSelected[cellKind] ??
                        AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED;
                    const highlightColor = annotations.findIndex(
                        (annotation) =>
                            annotation.annotationCellId ===
                            selected.annotationCellId,
                    );
                    const passagesOfTheAnnotation =
                        annotations[highlightColor]?.passages ?? [];
                    const passages = passagesOfTheAnnotation.map(
                        (storyWordRange) => storyWords.spans(storyWordRange),
                    );
                    const passageIds = passagesOfTheAnnotation.map(
                        (storyWordRange) => storyWordRange.passageId,
                    );
                    const passageSelected = passagesOfTheAnnotation.findIndex(
                        (storyWordRange) =>
                            storyWordRange.passageId === selected.passageId,
                    );
                    return {
                        cellKind,
                        annotationCellId: selected.annotationCellId,
                        highlightColor,
                        passages,
                        passageIds,
                        passageSelected:
                            passageSelected === -1 ? null : passageSelected,
                    };
                },
            ),
        [authorDocument, storyWords, storyAnnotationsSelected],
    );
    return storyAnnotationsShown;
}

export function useAuthorFileEditorStoryAnnotations(
    authorDocument: Storydoc.Document,
) {
    const { selectThePassage } =
        AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const storyAnnotationsShown =
        useAuthorFileEditorStoryAnnotationsShown(authorDocument);
    const storyTextHighlightsByCellId = React.useMemo(() => {
        const byCellId = new Map<
            string,
            MarkdownEditorStoryTextHighlight.MarkdownEditorStoryTextHighlight[]
        >();
        for (const annotation of storyAnnotationsShown) {
            annotation.passages.forEach((passage, passageIndex) => {
                for (const span of passage) {
                    byCellId.set(span.cellId, [
                        ...(byCellId.get(span.cellId) ?? []),
                        {
                            startCharacterOffsetInCell:
                                span.startCharacterOffsetInCell,
                            endCharacterOffsetInCell:
                                span.endCharacterOffsetInCell,
                            highlightColor: annotation.highlightColor,
                            emphasized:
                                passageIndex === annotation.passageSelected,
                        },
                    ]);
                }
            });
        }
        return byCellId;
    }, [storyAnnotationsShown]);

    function selectThePassagesClicked(cellId: string, clickedAt: number): void {
        for (const annotation of storyAnnotationsShown) {
            const passageClicked = annotation.passages.findIndex((passage) =>
                passage.some(
                    (span) =>
                        span.cellId === cellId &&
                        span.startCharacterOffsetInCell <= clickedAt &&
                        clickedAt < span.endCharacterOffsetInCell,
                ),
            );
            if (passageClicked >= 0) {
                selectThePassage(
                    annotation.cellKind,
                    annotation.passageIds[passageClicked],
                );
            }
        }
    }

    return {
        storyTextHighlightsByCellId,
        selectThePassagesClicked,
    };
}
