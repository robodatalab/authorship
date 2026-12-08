import * as React from "react";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import * as AuthorFileEditorStoryGraph from "../AuthorFileEditorStoryGraph";
import type * as StoryGraphLayout from "../StoryGraphLayout";
import * as CellZoomController from "../../controllers/cell_zoom_controller";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import type * as Storydoc from "authordoc/storydoc";
import * as PaneOfCellKind from "./pane_of_cell_kind";

const STORY_GRAPH = "Graph";

const WHAT_THE_METADATA_PANE_SHOWS = [
    PaneOfCellKind.METADATA_PANE,
    STORY_GRAPH,
];

interface AuthorFileEditorMetadataPaneProps {
    story: Storydoc.Document;
    children: React.ReactNode;
}

export function MetadataPane({
    story,
    children,
}: AuthorFileEditorMetadataPaneProps) {
    const {
        storyAnnotationsSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const [metadataPaneShows, showInTheMetadataPane] = React.useState(
        PaneOfCellKind.METADATA_PANE,
    );

    function showTheEventInTheManuscript(
        plotNode: StoryGraphLayout.StoryGraphPlotNode,
    ): void {
        selectTheStoryAnnotation(PlotCell.PLOT, plotNode.plotId);
        selectThePassage(PlotCell.PLOT, plotNode.nodeId);
        if (plotNode.storyWordRange === null) {
            return;
        }
        const storyWords = new StoryWordsIterator.StoryWordsIterator(story);
        const storyTextSpans = storyWords.spans(plotNode.storyWordRange);
        const firstSpan = storyTextSpans[0] ?? null;
        if (firstSpan === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCellText(
            firstSpan.cellId,
            firstSpan.startCharacterOffsetInCell,
            firstSpan.endCharacterOffsetInCell,
        );
    }

    return (
        <section
            className="author-file-editor-pane author-file-editor-metadata-pane"
            aria-label={PaneOfCellKind.METADATA_PANE}
        >
            <div
                className="author-file-editor-pane-title author-file-editor-pane-tabs"
                role="tablist"
            >
                {WHAT_THE_METADATA_PANE_SHOWS.map((shown) => (
                    <button
                        key={shown}
                        type="button"
                        role="tab"
                        className="author-file-editor-pane-tab"
                        aria-selected={shown === metadataPaneShows}
                        onClick={() => showInTheMetadataPane(shown)}
                    >
                        {shown}
                    </button>
                ))}
            </div>
            {metadataPaneShows === PaneOfCellKind.METADATA_PANE ? (
                children
            ) : (
                <AuthorFileEditorStoryGraph.AuthorFileEditorStoryGraph
                    story={story}
                    plotEventSelected={
                        storyAnnotationsSelected[PlotCell.PLOT] ??
                        AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED
                    }
                    onEventChosen={showTheEventInTheManuscript}
                />
            )}
        </section>
    );
}
