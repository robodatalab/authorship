import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { AuthorFileEditorMainMenu } from "../AuthorFileEditorMainMenu";
import {
    NO_STORY_ANNOTATION_SELECTED,
    useAuthorFileEditorSelection,
} from "../AuthorFileEditorSelectionFence";
import { AuthorFileEditorPartAndChapterInView } from "../AuthorFileEditorPartAndChapterInView";
import { AuthorFileEditorStoryGeneration } from "../AuthorFileEditorStoryGeneration";
import { AuthorFileEditorSuggestionNavigator } from "../AuthorFileEditorSuggestionNavigator";
import { AuthorFileEditorStoryGraph } from "../AuthorFileEditorStoryGraph";
import type { StoryGraphPlotNode } from "../StoryGraphLayout";
import { isDrawnOnCell } from "../AuthorFileEditorCell";
import {
    AuthorFileEditorFindBar,
    useAuthorFileEditorFind,
} from "../AuthorFileEditorFindBar";
import { AuthorFileEditorOverviewRuler } from "../AuthorFileEditorOverviewRuler";
import type { WebviewAuthorDocumentCommandCard } from "../author_file_editor_command_cards";
import type { AuthorFileEditorFindMatch } from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type { Cell } from "authordoc/cells/cell";
import { PLOT } from "authordoc/cells/plot_cell";
import { cellsBySection } from "authordoc/story_sections";
import { Document } from "authordoc/storydoc";
import {
    MarkdownEditorMediator,
    type ComponentWithCellTextLocation,
} from "../../markdown/MarkdownEditor";
import type { AuthorFileEditorCanvasProps } from "./AuthorFileEditorCanvas";
import { CellZoomController } from "../../controllers/cell_zoom_controller";
import type { LocateableText } from "../../controllers/cell_zoom_controller";
import { AuthorFileEditorCellList } from "./AuthorFileEditorCellList";
import { AuthorFileEditorPaneSplitter } from "./AuthorFileEditorPaneSplitter";
import { useAuthorFileEditorCellInView } from "./author_file_editor_cell_in_view";
import { useAuthorFileEditorStoryAnnotations } from "./author_file_editor_story_annotations";
import { MANUSCRIPT_PANE, METADATA_PANE } from "./pane_of_cell_kind";

const CELL_BUTTON_GROUP = "cell";

const INSERT_BUTTON_GROUP = "insert";

const STORY_GRAPH = "Graph";

const WHAT_THE_METADATA_PANE_SHOWS = [METADATA_PANE, STORY_GRAPH];

function selectMainMenuCommands(
    commands: WebviewAuthorDocumentCommandCard[],
    cells: Cell[],
): WebviewAuthorDocumentCommandCard[] {
    function everyCellIsDrawnOn(
        command: WebviewAuthorDocumentCommandCard,
    ): boolean {
        return (
            cells.length > 0 &&
            cells.every((cell) => isDrawnOnCell(command, cell.folded))
        );
    }

    function theOneOfItsGroupTheDocumentCallsFor(
        command: WebviewAuthorDocumentCommandCard,
    ): boolean {
        const asksAboutTheCells = commands.filter(
            (other) =>
                other.buttonGroup === command.buttonGroup &&
                other.drawnWhenTheCellIsFolded !== undefined,
        );
        return (
            (asksAboutTheCells.find(everyCellIsDrawnOn) ??
                asksAboutTheCells[0]) === command
        );
    }

    return commands.filter(
        (command) =>
            command.buttonGroup !== CELL_BUTTON_GROUP &&
            command.buttonGroup !== INSERT_BUTTON_GROUP &&
            command.runsCellsOfKind === undefined &&
            (command.drawnWhenTheCellIsFolded === undefined ||
                theOneOfItsGroupTheDocumentCallsFor(command)),
    );
}

export function AuthorFileEditorPanes({
    renderState,
    cellTypes,
    sendMessagesToVscode,
    cellRenderer,
}: AuthorFileEditorCanvasProps) {
    const {
        cells,
        commands,
        findMatches,
        wordsInTheDocument,
        storyGeneration,
        suggestions,
    } = renderState;
    const {
        storyAnnotationsSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = useAuthorFileEditorSelection();
    const cellCommands = commands.filter(
        (command) => command.buttonGroup === CELL_BUTTON_GROUP,
    );
    const insertCommand = commands.find(
        (command) => command.buttonGroup === INSERT_BUTTON_GROUP,
    );
    const authorDocument = useMemo(() => Document.fromCells(cells), [cells]);
    const authorDocumentCells = useMemo(
        () => [...authorDocument.cells],
        [authorDocument],
    );
    const sections = useMemo(
        () => cellsBySection(authorDocumentCells),
        [authorDocumentCells],
    );
    const {
        storyTextHighlightsByCellId,
        whatTheOverviewRulerShows,
        selectThePassagesClicked,
    } = useAuthorFileEditorStoryAnnotations(authorDocument);

    const cellsOnThePage = useRef<HTMLUListElement>(null);
    const [metadataPaneShows, showInTheMetadataPane] = useState(METADATA_PANE);
    const metadataOnThePage = useRef<HTMLUListElement>(null);
    const markdownEditorMediator = useRef<ComponentWithCellTextLocation>(null);
    useEffect(() => {
        const locateableText: LocateableText = {
            locationOfRenderedText: (editorId, from, to) => {
                const textOnScreen =
                    markdownEditorMediator.current?.locationOfRenderedText(
                        editorId,
                        from,
                        to,
                    ) ?? null;
                if (textOnScreen === null) {
                    return null;
                }
                return textOnScreen.startsAt.top;
            },
        };
        CellZoomController.registerLocateableText(
            METADATA_PANE,
            locateableText,
        );
        CellZoomController.registerLocateableText(
            MANUSCRIPT_PANE,
            locateableText,
        );
        return () => {
            CellZoomController.unregisterLocateableText(METADATA_PANE);
            CellZoomController.unregisterLocateableText(MANUSCRIPT_PANE);
        };
    }, []);
    const canvasDrawn = useRef<HTMLDivElement>(null);
    const suggestionShown = useRef<string | null>(null);
    const [metadataPaneWidth, resizeTheMetadataPane] = useState<number | null>(
        null,
    );
    const columnsOfThePanesResized =
        metadataPaneWidth === null
            ? undefined
            : `${metadataPaneWidth}px auto minmax(0, 1fr) auto`;
    const cellIdInView = useAuthorFileEditorCellInView(
        cellsOnThePage,
        sections,
    );

    const find = useAuthorFileEditorFind(
        findMatches,
        sendMessagesToVscode,
        cellsOnThePage,
    );

    const findMatchesByCellId = useMemo(() => {
        const byCellId = new Map<string, AuthorFileEditorFindMatch[]>();
        for (const match of find.found) {
            byCellId.set(match.cellId, [
                ...(byCellId.get(match.cellId) ?? []),
                match,
            ]);
        }
        return byCellId;
    }, [find.found]);

    const mainMenuCommands = selectMainMenuCommands(
        commands,
        authorDocumentCells,
    );

    function showTheEventInTheManuscript(plotNode: StoryGraphPlotNode): void {
        selectTheStoryAnnotation(PLOT, plotNode.plotId);
        selectThePassage(PLOT, plotNode.nodeId);
        if (plotNode.storyWordRange === null) {
            return;
        }
        sendMessagesToVscode({
            type: "showStoryWordRange",
            firstWord: plotNode.storyWordRange.firstWord,
            lastWord: plotNode.storyWordRange.lastWord,
        });
    }

    function bringTheStoryTextIntoView(top: number, bottom: number): void {
        const scrolled = cellsOnThePage.current;
        if (!scrolled) {
            return;
        }
        scrolled.scrollTop +=
            (top + bottom) / 2 -
            scrolled.getBoundingClientRect().top -
            scrolled.clientHeight / 2;
    }

    const shownByTheStoryGeneration = storyGeneration?.asked?.shown;
    const cellKindTheAuthorIsToReview =
        shownByTheStoryGeneration?.kind === "cells"
            ? shownByTheStoryGeneration.cellKind
            : null;

    useEffect(() => {
        const scrolled = metadataOnThePage.current;
        const firstOfTheKind = authorDocumentCells.find(
            (cell) => cell.kind === cellKindTheAuthorIsToReview,
        );
        if (!scrolled || firstOfTheKind === undefined) {
            return;
        }
        const drawn = scrolled.querySelector(
            `li[data-cell-id="${firstOfTheKind.uniqueId}"]`,
        );
        if (!drawn) {
            return;
        }
        scrolled.scrollTop +=
            drawn.getBoundingClientRect().top -
            scrolled.getBoundingClientRect().top;
    }, [storyGeneration?.asked?.stage]);

    const cellKindTheAuthorIsToAdd =
        shownByTheStoryGeneration?.kind === "command" &&
        shownByTheStoryGeneration.commandName === insertCommand?.commandName
            ? shownByTheStoryGeneration.cellKind
            : null;

    function bringTheSuggestionIntoView(step: number): void {
        const framesFound =
            canvasDrawn.current?.querySelectorAll("[data-suggestion-id]") ?? [];
        const framesOnThePage = [...framesFound];
        const count = framesOnThePage.length;
        if (count === 0) {
            return;
        }
        const idsOnThePage = framesOnThePage.map((frame) =>
            frame.getAttribute("data-suggestion-id"),
        );
        const standingOfTheOneShown = idsOnThePage.indexOf(
            suggestionShown.current,
        );
        const from =
            standingOfTheOneShown === -1
                ? step > 0
                    ? -1
                    : 0
                : standingOfTheOneShown;
        const shown = (from + step + count) % count;
        suggestionShown.current = idsOnThePage[shown];
        framesOnThePage[shown].scrollIntoView({
            block: "start",
            behavior: "smooth",
        });
    }

    function cellListOfThePane(
        pane: string,
        list: RefObject<HTMLUListElement | null>,
    ): ReactNode {
        return (
            <AuthorFileEditorCellList
                pane={pane}
                list={list}
                renderState={renderState}
                authorDocument={authorDocument}
                sections={sections}
                cellTypes={cellTypes}
                cellRenderer={cellRenderer}
                cellCommands={cellCommands}
                insertCommand={insertCommand}
                cellKindTheAuthorIsToAdd={cellKindTheAuthorIsToAdd}
                storyTextHighlightsByCellId={storyTextHighlightsByCellId}
                findMatchesByCellId={findMatchesByCellId}
                currentFindMatch={find.current}
                onStoryTextClicked={selectThePassagesClicked}
                onStoryTextShownAt={bringTheStoryTextIntoView}
                sendMessagesToVscode={sendMessagesToVscode}
            />
        );
    }

    return (
        <div
            className="author-file-editor-canvas"
            ref={canvasDrawn}
            style={{ gridTemplateColumns: columnsOfThePanesResized }}
        >
            <AuthorFileEditorMainMenu
                commands={mainMenuCommands}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                <AuthorFileEditorSuggestionNavigator
                    suggestionsLeft={suggestions.length}
                    goToThePreviousSuggestion={() =>
                        bringTheSuggestionIntoView(-1)
                    }
                    goToTheNextSuggestion={() => bringTheSuggestionIntoView(1)}
                />
                <AuthorFileEditorPartAndChapterInView
                    cells={authorDocumentCells}
                    cellIdInView={cellIdInView}
                    wordsInTheDocument={wordsInTheDocument}
                />
                <AuthorFileEditorFindBar find={find} />
                <AuthorFileEditorStoryGeneration
                    storyGeneration={storyGeneration}
                    suggestionsLeft={suggestions.length}
                    sendMessagesToVscode={sendMessagesToVscode}
                />
            </AuthorFileEditorMainMenu>
            <MarkdownEditorMediator
                ref={markdownEditorMediator}
                onEditingTheCell={(cellId) =>
                    sendMessagesToVscode({ type: "editing", cellId })
                }
            >
                <section
                    className="author-file-editor-pane author-file-editor-metadata-pane"
                    aria-label={METADATA_PANE}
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
                    {metadataPaneShows === METADATA_PANE ? (
                        cellListOfThePane(METADATA_PANE, metadataOnThePage)
                    ) : (
                        <AuthorFileEditorStoryGraph
                            story={authorDocument}
                            plotEventSelected={
                                storyAnnotationsSelected[PLOT] ??
                                NO_STORY_ANNOTATION_SELECTED
                            }
                            onEventChosen={showTheEventInTheManuscript}
                        />
                    )}
                </section>
                <AuthorFileEditorPaneSplitter
                    canvas={canvasDrawn}
                    onMetadataPaneResized={resizeTheMetadataPane}
                />
                <section
                    className="author-file-editor-pane author-file-editor-manuscript-pane"
                    aria-label={MANUSCRIPT_PANE}
                >
                    <h2 className="author-file-editor-pane-title">
                        {MANUSCRIPT_PANE}
                    </h2>
                    {cellListOfThePane(MANUSCRIPT_PANE, cellsOnThePage)}
                </section>
                <AuthorFileEditorOverviewRuler
                    scrolledList={cellsOnThePage}
                    marks={whatTheOverviewRulerShows.marks}
                    arrows={whatTheOverviewRulerShows.arrows}
                />
            </MarkdownEditorMediator>
        </div>
    );
}
