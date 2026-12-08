import * as React from "react";
import * as MultiEditorRenderTextLocator from "../markdown/MultiEditorRenderTextLocator";
import type * as WebviewRenderState from "../../vscode_runtime/webview_render_state";
import * as PlotsIterator from "authordoc/iterators/plots_iterator";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileEditorStoryAnnotations from "./author_file_editor_canvas/author_file_editor_story_annotations";
import "./VisualStorySidebar.css";

const VISUAL_STORY_SIDEBAR_COLORS_THE_STYLESHEET_DEFINES = 6;
const THINNEST_MARK_PX = 3;
const MARKS_START_AT_PX = 4;
const MARK_WIDTH_PX = 10;
const ARROWS_START_AT_PX = MARKS_START_AT_PX + MARK_WIDTH_PX + 2;
const ARROW_LANE_WIDTH_PX = 6;
const WHERE_AN_ARROW_LEAVES_A_MARK = 0.75;
const WHERE_AN_ARROW_ARRIVES_AT_A_MARK = 0.25;

interface VisualStorySidebarProps {
    renderState: WebviewRenderState.WebviewRenderState;
    scrolledList: React.RefObject<HTMLElement | null>;
}

function colorClassName(highlightColor: number): string {
    return `visual-story-sidebar-color-${highlightColor % VISUAL_STORY_SIDEBAR_COLORS_THE_STYLESHEET_DEFINES}`;
}

export function VisualStorySidebar({
    renderState,
    scrolledList,
}: VisualStorySidebarProps) {
    const story = React.useMemo(
        () => Storydoc.Document.fromCells(renderState.cells),
        [renderState.cells],
    );
    const storyAnnotationsShown =
        AuthorFileEditorStoryAnnotations.useAuthorFileEditorStoryAnnotationsShown(
            story,
        );
    const drawnOn = React.useRef<HTMLDivElement>(null);
    const renderTextLocator =
        MultiEditorRenderTextLocator.useMultiEditorRenderTextLocator();
    const [areaInView, showTheAreaInView] = React.useState({
        top: 0,
        height: 0,
    });
    const [passagesOnTheSidebar, placeThePassages] = React.useState<
        ({ top: number; height: number } | null)[][]
    >([]);

    React.useLayoutEffect(() => {
        const sidebar = drawnOn.current;
        const list = scrolledList.current;
        if (sidebar === null || list === null) {
            return;
        }
        const sidebarPixelsPerListPixel = (): number => {
            const sidebarDrawnAt = sidebar.getBoundingClientRect();
            return list.scrollHeight > 0
                ? sidebarDrawnAt.height / list.scrollHeight
                : 0;
        };
        const showWhatIsInView = (): void => {
            const scale = sidebarPixelsPerListPixel();
            showTheAreaInView({
                top: list.scrollTop * scale,
                height: list.clientHeight * scale,
            });
        };
        const drawTheSidebar = (): void => {
            const listDrawnAt = list.getBoundingClientRect();
            const scale = sidebarPixelsPerListPixel();
            const placed = storyAnnotationsShown.map((storyAnnotation) =>
                storyAnnotation.passages.map((passage) => {
                    const spansDrawnAt = passage.map((span) =>
                        renderTextLocator.locationOfRenderedText(
                            span.cellId,
                            span.startCharacterOffsetInCell,
                            span.endCharacterOffsetInCell,
                        ),
                    );
                    const firstSpanDrawnAt = spansDrawnAt[0];
                    const lastSpanDrawnAt =
                        spansDrawnAt[spansDrawnAt.length - 1];
                    if (!firstSpanDrawnAt || !lastSpanDrawnAt) {
                        return null;
                    }
                    const top =
                        (firstSpanDrawnAt.startsAt.top -
                            listDrawnAt.top +
                            list.scrollTop) *
                        scale;
                    const bottom =
                        (lastSpanDrawnAt.endsAt.bottom -
                            listDrawnAt.top +
                            list.scrollTop) *
                        scale;
                    return {
                        top,
                        height: Math.max(THINNEST_MARK_PX, bottom - top),
                    };
                }),
            );
            placeThePassages(placed);
            showWhatIsInView();
        };
        drawTheSidebar();
        list.addEventListener("scroll", showWhatIsInView);
        const watching = new ResizeObserver(drawTheSidebar);
        watching.observe(list);
        const cellsDrawn = list.querySelectorAll("li[data-cell-id]");
        for (const cellDrawn of cellsDrawn) {
            watching.observe(cellDrawn);
        }
        return () => {
            list.removeEventListener("scroll", showWhatIsInView);
            watching.disconnect();
        };
    }, [storyAnnotationsShown, scrolledList, renderTextLocator]);

    const plots = new PlotsIterator.PlotsIterator(story);
    const plotCells = Array.from(plots);
    const arrowsOnTheSidebar: {
        leavesAt: number;
        arrivesAt: number;
        lane: number;
        highlightColor: number;
    }[] = [];
    for (const [
        storyAnnotationIndex,
        storyAnnotation,
    ] of storyAnnotationsShown.entries()) {
        const passageSelected = storyAnnotation.passageSelected;
        const plotCell = plotCells.find(
            (plot) => plot.uniqueId === storyAnnotation.annotationCellId,
        );
        if (plotCell === undefined || passageSelected === null) {
            continue;
        }
        // The marks are the plot's passages, and only an event the story
        // tells has one, so an edge is drawn between the events' passages.
        const nodeSelected = storyAnnotation.passageIds[passageSelected];
        const passagesOfThePlot =
            passagesOnTheSidebar[storyAnnotationIndex] ?? [];
        for (const edge of plotCell.edges) {
            const fromPassage = storyAnnotation.passageIds.indexOf(
                edge.fromNodeId,
            );
            const toPassage = storyAnnotation.passageIds.indexOf(edge.toNodeId);
            const leaves = passagesOfThePlot[fromPassage];
            const arrives = passagesOfThePlot[toPassage];
            const touchesTheNodeSelected =
                edge.fromNodeId === nodeSelected ||
                edge.toNodeId === nodeSelected;
            if (!touchesTheNodeSelected || !leaves || !arrives) {
                continue;
            }
            const leavesAt =
                leaves.top + leaves.height * WHERE_AN_ARROW_LEAVES_A_MARK;
            const arrivesAt =
                arrives.top + arrives.height * WHERE_AN_ARROW_ARRIVES_AT_A_MARK;
            const top = Math.min(leavesAt, arrivesAt);
            const bottom = Math.max(leavesAt, arrivesAt);
            const lanesTaken = arrowsOnTheSidebar
                .filter(
                    (drawn) =>
                        Math.min(drawn.leavesAt, drawn.arrivesAt) <= bottom &&
                        top <= Math.max(drawn.leavesAt, drawn.arrivesAt),
                )
                .map((drawn) => drawn.lane);
            let lane = ARROWS_START_AT_PX + ARROW_LANE_WIDTH_PX;
            while (lanesTaken.includes(lane)) {
                lane += ARROW_LANE_WIDTH_PX;
            }
            arrowsOnTheSidebar.push({
                leavesAt,
                arrivesAt,
                lane,
                highlightColor: storyAnnotation.highlightColor,
            });
        }
    }

    return (
        <div ref={drawnOn} className="visual-story-sidebar" aria-hidden="true">
            <svg className="visual-story-sidebar-drawing">
                <rect
                    className="visual-story-sidebar-area-in-view"
                    x={0}
                    y={areaInView.top}
                    width="100%"
                    height={areaInView.height}
                />
                {storyAnnotationsShown.map(
                    (storyAnnotation, storyAnnotationIndex) =>
                        storyAnnotation.passages.map(
                            (_passage, passageIndex) => {
                                const placed =
                                    passagesOnTheSidebar[
                                        storyAnnotationIndex
                                    ]?.[passageIndex];
                                if (!placed) {
                                    return null;
                                }
                                const markColor = colorClassName(
                                    storyAnnotation.highlightColor,
                                );
                                const isDimmed =
                                    storyAnnotation.passageSelected !== null &&
                                    passageIndex !==
                                        storyAnnotation.passageSelected;
                                return (
                                    <rect
                                        key={`${storyAnnotation.cellKind}:${passageIndex}`}
                                        className={
                                            isDimmed
                                                ? `visual-story-sidebar-mark visual-story-sidebar-mark-dimmed ${markColor}`
                                                : `visual-story-sidebar-mark ${markColor}`
                                        }
                                        x={MARKS_START_AT_PX}
                                        y={placed.top}
                                        width={MARK_WIDTH_PX}
                                        height={placed.height}
                                    />
                                );
                            },
                        ),
                )}
                {arrowsOnTheSidebar.map((arrow, arrowIndex) => (
                    <g
                        key={arrowIndex}
                        className={`visual-story-sidebar-arrow ${colorClassName(arrow.highlightColor)}`}
                    >
                        <path
                            className="visual-story-sidebar-arrow-line"
                            d={`M ${ARROWS_START_AT_PX} ${arrow.leavesAt} H ${arrow.lane} V ${arrow.arrivesAt} H ${ARROWS_START_AT_PX}`}
                        />
                        <path
                            className="visual-story-sidebar-arrowhead"
                            d={`M ${ARROWS_START_AT_PX} ${arrow.arrivesAt} l 5 -3 v 6 z`}
                        />
                    </g>
                ))}
            </svg>
        </div>
    );
}
