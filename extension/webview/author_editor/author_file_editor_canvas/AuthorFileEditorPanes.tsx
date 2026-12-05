import * as React from "react";
import * as AuthorFileEditorMainMenu from "../AuthorFileEditorMainMenu";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import * as AuthorFileEditorPartAndChapterInView from "../AuthorFileEditorPartAndChapterInView";
import * as AuthorFileEditorStoryGeneration from "../AuthorFileEditorStoryGeneration";
import * as AuthorFileEditorSuggestionNavigator from "../AuthorFileEditorSuggestionNavigator";
import * as AuthorFileEditorStoryGraph from "../AuthorFileEditorStoryGraph";
import type * as StoryGraphLayout from "../StoryGraphLayout";
import * as AuthorFileEditorCell from "../AuthorFileEditorCell";
import * as AuthorFileEditorFindBar from "../AuthorFileEditorFindBar";
import * as AuthorFileEditorOverviewRuler from "../AuthorFileEditorOverviewRuler";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";
import type * as FindInTheDocument from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as Cell from "authordoc/storydoc/cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as Parser from "authordoc/storydoc/parser";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as StorySections from "authordoc/story_sections";
import * as Storydoc from "authordoc/storydoc";
import * as MarkdownEditorMediator from "../../markdown/MarkdownEditorMediator";
import type * as AuthorFileEditorCanvas from "./AuthorFileEditorCanvas";
import * as CellZoomController from "../../controllers/cell_zoom_controller";
import * as AuthorFileEditorCellList from "./AuthorFileEditorCellList";
import * as AuthorFileEditorPaneSplitter from "./AuthorFileEditorPaneSplitter";
import * as AuthorFileEditorCellInView from "./author_file_editor_cell_in_view";
import * as AuthorFileEditorStoryAnnotations from "./author_file_editor_story_annotations";
import * as PaneOfCellKind from "./pane_of_cell_kind";

const CELL_BUTTON_GROUP = "cell";

const INSERT_BUTTON_GROUP = "insert";

const STORY_GRAPH = "Graph";

const WHAT_THE_METADATA_PANE_SHOWS = [
    PaneOfCellKind.METADATA_PANE,
    STORY_GRAPH,
];

function selectMainMenuCommands(
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[],
    cells: Cell.Cell[],
): AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[] {
    function everyCellIsDrawnOn(
        command: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard,
    ): boolean {
        return (
            cells.length > 0 &&
            cells.every((cell) =>
                AuthorFileEditorCell.isDrawnOnCell(command, cell.getFolded()),
            )
        );
    }

    function theOneOfItsGroupTheDocumentCallsFor(
        command: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard,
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
}: AuthorFileEditorCanvas.AuthorFileEditorCanvasProps) {
    const {
        cells,
        commands,
        findMatches,
        wordsInTheDocument,
        storyGeneration,
    } = renderState;
    const {
        storyAnnotationsSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const cellCommands = commands.filter(
        (command) => command.buttonGroup === CELL_BUTTON_GROUP,
    );
    const insertCommand = commands.find(
        (command) => command.buttonGroup === INSERT_BUTTON_GROUP,
    );
    const authorDocument = React.useMemo(
        () => Storydoc.Document.fromCells(cells),
        [cells],
    );
    const authorDocumentCells = React.useMemo(
        () => [...authorDocument.cells],
        [authorDocument],
    );
    const sections = React.useMemo(
        () => StorySections.cellsBySection(authorDocumentCells),
        [authorDocumentCells],
    );
    const cellsWithASuggestion = authorDocumentCells.filter((cell) =>
        cell.hasSuggestion(),
    );
    const suggestionsLeft = cellsWithASuggestion.length;
    const {
        storyTextHighlightsByCellId,
        whatTheOverviewRulerShows,
        selectThePassagesClicked,
    } =
        AuthorFileEditorStoryAnnotations.useAuthorFileEditorStoryAnnotations(
            authorDocument,
        );

    const cellsOnThePage = React.useRef<HTMLUListElement>(null);
    const [metadataPaneShows, showInTheMetadataPane] = React.useState(
        PaneOfCellKind.METADATA_PANE,
    );
    const metadataOnThePage = React.useRef<HTMLUListElement>(null);
    const markdownEditorMediator =
        React.useRef<MarkdownEditorMediator.ComponentWithCellTextLocation>(
            null,
        );
    React.useEffect(() => {
        const locateableText: CellZoomController.LocateableText = {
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
        CellZoomController.CellZoomController.registerLocateableText(
            PaneOfCellKind.METADATA_PANE,
            locateableText,
        );
        CellZoomController.CellZoomController.registerLocateableText(
            PaneOfCellKind.MANUSCRIPT_PANE,
            locateableText,
        );
        return () => {
            CellZoomController.CellZoomController.unregisterLocateableText(
                PaneOfCellKind.METADATA_PANE,
            );
            CellZoomController.CellZoomController.unregisterLocateableText(
                PaneOfCellKind.MANUSCRIPT_PANE,
            );
        };
    }, []);
    const canvasDrawn = React.useRef<HTMLDivElement>(null);
    const suggestionShown = React.useRef<string | null>(null);
    const [metadataPaneWidth, resizeTheMetadataPane] = React.useState<
        number | null
    >(null);
    const columnsOfThePanesResized =
        metadataPaneWidth === null
            ? undefined
            : `${metadataPaneWidth}px auto minmax(0, 1fr) auto`;
    const cellIdInView =
        AuthorFileEditorCellInView.useAuthorFileEditorCellInView(
            cellsOnThePage,
            sections,
        );

    const find = AuthorFileEditorFindBar.useAuthorFileEditorFind(
        findMatches,
        sendMessagesToVscode,
    );

    const findMatchesByCellId = React.useMemo(() => {
        const byCellId = new Map<
            string,
            FindInTheDocument.AuthorFileEditorFindMatch[]
        >();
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

    function showTheEventInTheManuscript(
        plotNode: StoryGraphLayout.StoryGraphPlotNode,
    ): void {
        selectTheStoryAnnotation(PlotCell.PLOT, plotNode.plotId);
        selectThePassage(PlotCell.PLOT, plotNode.nodeId);
        if (plotNode.storyWordRange === null) {
            return;
        }
        const storyWords = new StoryWordsIterator.StoryWordsIterator(
            authorDocument,
        );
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

    const shownByTheStoryGeneration = storyGeneration?.asked?.shown;
    const cellKindTheAuthorIsToReview =
        shownByTheStoryGeneration?.kind === "cells"
            ? shownByTheStoryGeneration.cellKind
            : null;

    React.useEffect(() => {
        const firstOfTheKind =
            authorDocumentCells.find((cell) => {
                const cellAsWritten = cell.serialize();
                const cellKind = Parser.deserializeKind(cellAsWritten);
                return cellKind === cellKindTheAuthorIsToReview;
            }) ?? null;
        if (firstOfTheKind === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCell(
            firstOfTheKind.uniqueId,
        );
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
        const cellIdOfTheSuggestion = idsOnThePage[shown];
        suggestionShown.current = cellIdOfTheSuggestion;
        if (cellIdOfTheSuggestion === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCell(cellIdOfTheSuggestion);
    }

    function cellListOfThePane(
        pane: string,
        list: React.RefObject<HTMLUListElement | null>,
    ): React.ReactNode {
        return (
            <AuthorFileEditorCellList.AuthorFileEditorCellList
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
            <AuthorFileEditorMainMenu.AuthorFileEditorMainMenu
                commands={mainMenuCommands}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                <AuthorFileEditorSuggestionNavigator.AuthorFileEditorSuggestionNavigator
                    suggestionsLeft={suggestionsLeft}
                    goToThePreviousSuggestion={() =>
                        bringTheSuggestionIntoView(-1)
                    }
                    goToTheNextSuggestion={() => bringTheSuggestionIntoView(1)}
                />
                <AuthorFileEditorPartAndChapterInView.AuthorFileEditorPartAndChapterInView
                    cells={authorDocumentCells}
                    cellIdInView={cellIdInView}
                    wordsInTheDocument={wordsInTheDocument}
                />
                <AuthorFileEditorFindBar.AuthorFileEditorFindBar find={find} />
                <AuthorFileEditorStoryGeneration.AuthorFileEditorStoryGeneration
                    storyGeneration={storyGeneration}
                    suggestionsLeft={suggestionsLeft}
                    sendMessagesToVscode={sendMessagesToVscode}
                />
            </AuthorFileEditorMainMenu.AuthorFileEditorMainMenu>
            <MarkdownEditorMediator.MarkdownEditorMediator
                ref={markdownEditorMediator}
                onEditingTheCell={(cellId) =>
                    sendMessagesToVscode({ type: "editing", cellId })
                }
            >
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
                        cellListOfThePane(
                            PaneOfCellKind.METADATA_PANE,
                            metadataOnThePage,
                        )
                    ) : (
                        <AuthorFileEditorStoryGraph.AuthorFileEditorStoryGraph
                            story={authorDocument}
                            plotEventSelected={
                                storyAnnotationsSelected[PlotCell.PLOT] ??
                                AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED
                            }
                            onEventChosen={showTheEventInTheManuscript}
                        />
                    )}
                </section>
                <AuthorFileEditorPaneSplitter.AuthorFileEditorPaneSplitter
                    canvas={canvasDrawn}
                    onMetadataPaneResized={resizeTheMetadataPane}
                />
                <section
                    className="author-file-editor-pane author-file-editor-manuscript-pane"
                    aria-label={PaneOfCellKind.MANUSCRIPT_PANE}
                >
                    <h2 className="author-file-editor-pane-title">
                        {PaneOfCellKind.MANUSCRIPT_PANE}
                    </h2>
                    {cellListOfThePane(
                        PaneOfCellKind.MANUSCRIPT_PANE,
                        cellsOnThePage,
                    )}
                </section>
                <AuthorFileEditorOverviewRuler.AuthorFileEditorOverviewRuler
                    scrolledList={cellsOnThePage}
                    marks={whatTheOverviewRulerShows.marks}
                    arrows={whatTheOverviewRulerShows.arrows}
                />
            </MarkdownEditorMediator.MarkdownEditorMediator>
        </div>
    );
}
