import * as React from "react";
import * as ReactBootstrap from "react-bootstrap";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as DepthFirstPlacesIterator from "authordoc/iterators/depth_first_places_iterator";
import * as PlotsIterator from "authordoc/iterators/plots_iterator";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as TopLevelPlacesIterator from "authordoc/iterators/top_level_places_iterator";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import type * as Storydoc from "authordoc/storydoc";
import * as ComponentZoomController from "../view_controllers/component_zoom_controller";
import * as AuthorFileEditorSelectionFence from "./AuthorFileEditorSelectionFence";
import * as StoryGraphLayout from "./StoryGraphLayout";
import "./AuthorFileEditorStoryGraph.css";

const UNTITLED = "Untitled";
const UNTITLED_EVENT = "Untitled event";

interface AuthorFileEditorStoryGraphView {
    name: string;
    railsOf: (
        story: Storydoc.Document,
    ) => (readonly [string, string, number])[];
    railIdsOf: (event: StoryGraphLayout.StoryGraphEvent) => readonly string[];
}

const PLOTS_VIEW: AuthorFileEditorStoryGraphView = {
    name: "Plots",
    railsOf: (story) => {
        const plots = new PlotsIterator.PlotsIterator(story);
        return Array.from(
            plots,
            (plot) => [plot.uniqueId, plot.title || UNTITLED, 0] as const,
        );
    },
    railIdsOf: (event) => event.plotIds,
};

const CHARACTERS_VIEW: AuthorFileEditorStoryGraphView = {
    name: "Characters",
    railsOf: (story) =>
        story.cells
            .filter((cell) => cell instanceof CharacterCell.CharacterCell)
            .map(
                (character) =>
                    [
                        character.uniqueId,
                        character.title || UNTITLED,
                        0,
                    ] as const,
            ),
    railIdsOf: (event) => event.characterIds,
};

function railsOfTheNestedPlaces(
    story: Storydoc.Document,
): (readonly [string, string, number])[] {
    const topLevelPlaces = new TopLevelPlacesIterator.TopLevelPlacesIterator(
        story,
    );
    const rails: (readonly [string, string, number])[] = [];
    for (const place of topLevelPlaces) {
        rails.push([place.uniqueId, place.title || UNTITLED, 0]);
        const placesWithin =
            new DepthFirstPlacesIterator.DepthFirstPlacesIterator(story, place);
        for (const nested of placesWithin) {
            const depth = nested.ancestors(story).length;
            rails.push([nested.uniqueId, nested.title || UNTITLED, depth]);
        }
    }
    return rails;
}

const PLACES_VIEW: AuthorFileEditorStoryGraphView = {
    name: "Places",
    railsOf: railsOfTheNestedPlaces,
    railIdsOf: (event) => [event.placeId],
};

const STORY_GRAPH_VIEWS = [PLOTS_VIEW, CHARACTERS_VIEW, PLACES_VIEW];

interface AuthorFileEditorStoryGraphProps {
    story: Storydoc.Document;
}

export function AuthorFileEditorStoryGraph({
    story,
}: AuthorFileEditorStoryGraphProps) {
    const {
        storyAnnotationsSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const plotEventSelected =
        storyAnnotationsSelected[PlotCell.PLOT] ??
        AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED;
    const [viewShown, showTheView] = React.useState(PLOTS_VIEW);
    const arrowheadId = React.useId();
    const arrowheadOfTheSelectedEventId = React.useId();
    const layout = React.useMemo(() => {
        const rails = viewShown.railsOf(story);
        const laidOut = new StoryGraphLayout.StoryGraphLayout(
            story,
            rails,
            viewShown.railIdsOf,
        );
        return laidOut;
    }, [story, viewShown]);
    const eventSelected = layout.events.find((event) =>
        event.plotNodes.some(
            (plotNode) =>
                plotNode.plotId === plotEventSelected.annotationCellId &&
                plotNode.nodeId === plotEventSelected.passageId,
        ),
    );
    const eventIdSelected = eventSelected?.eventId ?? null;
    const arrowsOfTheSelectedEvent = layout.arrows.filter(
        (arrow) =>
            arrow.fromEventId === eventIdSelected ||
            arrow.toEventId === eventIdSelected,
    );
    const arrowsOfOtherEvents = layout.arrows.filter(
        (arrow) => !arrowsOfTheSelectedEvent.includes(arrow),
    );

    function chooseTheEvent(box: StoryGraphLayout.StoryGraphBox): void {
        const event = layout.events.find(
            (laidOut) => laidOut.eventId === box.eventId,
        )!;
        const [firstPlotNode] = event.plotNodes;
        const plotNodeOfTheRail = event.plotNodes.find(
            (plotNode) => plotNode.plotId === box.railId,
        );
        const plotNode = plotNodeOfTheRail ?? firstPlotNode;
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
        ComponentZoomController.ComponentZoomController.zoomOnText(
            firstSpan.cellId,
            firstSpan.startCharacterOffsetInCell,
            firstSpan.endCharacterOffsetInCell,
        );
    }

    function showTheViewNamed(viewName: string | null): void {
        const view = STORY_GRAPH_VIEWS.find(
            (storyGraphView) => storyGraphView.name === viewName,
        )!;
        showTheView(view);
    }

    const chart = (
        <div className="author-file-editor-story-graph-chart">
            <div
                className="author-file-editor-story-graph-drawn"
                style={{ width: layout.width, height: layout.height }}
            >
                {layout.columns.map((column) => (
                    <span
                        key={column.middle}
                        className="author-file-editor-story-graph-moment"
                        style={{ left: column.middle }}
                    >
                        {column.momentWritten}
                    </span>
                ))}
                {layout.rails.map((rail) => (
                    <div
                        key={rail.railId}
                        className="author-file-editor-story-graph-rail"
                        style={{
                            left: rail.left,
                            top: rail.top,
                            height: rail.enclosedHeight,
                        }}
                    >
                        <span
                            className="author-file-editor-story-graph-rail-title"
                            style={{
                                top: rail.height / 2,
                                width: rail.titleWidth,
                            }}
                            title={rail.title}
                        >
                            {rail.title}
                        </span>
                    </div>
                ))}
                <svg
                    className="author-file-editor-story-graph-arrows"
                    width={layout.width}
                    height={layout.height}
                >
                    <defs>
                        <marker
                            id={arrowheadId}
                            className="author-file-editor-story-graph-arrowhead"
                            viewBox="0 0 10 10"
                            refX="10"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto-start-reverse"
                        >
                            <path d="M 0 0 L 10 5 L 0 10 z" />
                        </marker>
                        <marker
                            id={arrowheadOfTheSelectedEventId}
                            className="author-file-editor-story-graph-arrowhead-of-the-selected-event"
                            viewBox="0 0 10 10"
                            refX="10"
                            refY="5"
                            markerWidth="4"
                            markerHeight="4"
                            orient="auto-start-reverse"
                        >
                            <path d="M 0 0 L 10 5 L 0 10 z" />
                        </marker>
                    </defs>
                    {arrowsOfOtherEvents.map((arrow, drawn) => (
                        <path
                            key={`${arrow.fromEventId}>${arrow.toEventId}#${drawn}`}
                            className="author-file-editor-story-graph-arrow"
                            d={arrow.path}
                            markerEnd={`url(#${arrowheadId})`}
                        />
                    ))}
                    {arrowsOfTheSelectedEvent.map((arrow, drawn) => (
                        <path
                            key={`${arrow.fromEventId}>${arrow.toEventId}#${drawn}`}
                            className="author-file-editor-story-graph-arrow author-file-editor-story-graph-arrow-of-the-selected-event"
                            d={arrow.path}
                            markerEnd={`url(#${arrowheadOfTheSelectedEventId})`}
                        />
                    ))}
                </svg>
                {layout.boxes.map((box) => (
                    <button
                        key={`${box.eventId}#${box.railId}`}
                        type="button"
                        className={
                            box.eventId === eventIdSelected
                                ? "author-file-editor-story-graph-event author-file-editor-story-graph-event-selected"
                                : "author-file-editor-story-graph-event"
                        }
                        style={{
                            left: box.left,
                            top: box.top,
                            width: box.width,
                            height: box.height,
                        }}
                        title={box.summary}
                        onClick={() => chooseTheEvent(box)}
                    >
                        {box.summary || UNTITLED_EVENT}
                    </button>
                ))}
            </div>
        </div>
    );

    return (
        <div className="author-file-editor-story-graph">
            <ReactBootstrap.Tabs
                id="story-graph-views"
                variant="pills"
                className="px-2 py-1 gap-1"
                activeKey={viewShown.name}
                onSelect={showTheViewNamed}
                transition={false}
                mountOnEnter={true}
                unmountOnExit={true}
            >
                {STORY_GRAPH_VIEWS.map((view) => (
                    <ReactBootstrap.Tab
                        key={view.name}
                        eventKey={view.name}
                        title={view.name}
                    >
                        {chart}
                    </ReactBootstrap.Tab>
                ))}
            </ReactBootstrap.Tabs>
        </div>
    );
}
