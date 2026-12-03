import * as React from "react";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import type * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";

export const STORY_ANNOTATION_KINDS = [
    SalientConceptCell.SALIENT_CONCEPT,
    PlotCell.PLOT,
];

export interface StoryAnnotationSelected {
    annotationCellId: string | null;
    passageId: string | null;
}

export const NO_STORY_ANNOTATION_SELECTED: StoryAnnotationSelected = {
    annotationCellId: null,
    passageId: null,
};

export interface AuthorFileEditorSelection {
    storyAnnotationsSelected: Readonly<Record<string, StoryAnnotationSelected>>;
    storyTextSelected: StoryWordsIterator.StoryTextSpan | null;
    selectTheStoryAnnotation(
        cellKind: string,
        annotationCellId: string | null,
    ): void;
    selectThePassage(cellKind: string, passageId: string | null): void;
    selectTheStoryText(
        storyTextSelected: StoryWordsIterator.StoryTextSpan | null,
    ): void;
}

export const AuthorFileEditorSelectionContext =
    React.createContext<AuthorFileEditorSelection | null>(null);

export function AuthorFileEditorSelectionFence({
    children,
}: {
    children: React.ReactNode;
}) {
    const [storyAnnotationsSelected, selectTheStoryAnnotations] =
        React.useState<Readonly<Record<string, StoryAnnotationSelected>>>({});
    const [storyTextSelected, selectTheStoryText] =
        React.useState<StoryWordsIterator.StoryTextSpan | null>(null);
    const selection = React.useMemo<AuthorFileEditorSelection>(
        () => ({
            storyAnnotationsSelected,
            storyTextSelected,
            selectTheStoryAnnotation: (cellKind, annotationCellId) =>
                selectTheStoryAnnotations((selectedBefore) => ({
                    ...selectedBefore,
                    [cellKind]: { annotationCellId, passageId: null },
                })),
            selectThePassage: (cellKind, passageId) =>
                selectTheStoryAnnotations((selectedBefore) => {
                    const annotationSelected =
                        selectedBefore[cellKind] ??
                        NO_STORY_ANNOTATION_SELECTED;
                    return {
                        ...selectedBefore,
                        [cellKind]: {
                            annotationCellId:
                                annotationSelected.annotationCellId,
                            passageId,
                        },
                    };
                }),
            selectTheStoryText,
        }),
        [storyAnnotationsSelected, storyTextSelected],
    );
    return (
        <AuthorFileEditorSelectionContext.Provider value={selection}>
            {children}
        </AuthorFileEditorSelectionContext.Provider>
    );
}

export function useAuthorFileEditorSelection(): AuthorFileEditorSelection {
    const selection = React.useContext(AuthorFileEditorSelectionContext);
    if (!selection) {
        throw new Error(
            "The selection can only be used inside an AuthorFileEditorSelectionFence.",
        );
    }
    return selection;
}
