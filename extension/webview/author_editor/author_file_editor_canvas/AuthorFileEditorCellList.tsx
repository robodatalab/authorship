import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { AuthorFileEditorCellState } from "../AuthorFileEditorCell";
import type { IdentifiableCell } from "../AuthorFileEditorCell";
import { useAuthorFileEditorSelection } from "../AuthorFileEditorSelectionFence";
import type { WebviewAuthorDocumentCommandCard } from "../author_file_editor_command_cards";
import { CellZoomController } from "../../controllers/cell_zoom_controller";
import type {
    LocateableCells,
    Scrollable,
} from "../../controllers/cell_zoom_controller";
import type { MarkdownEditorStoryTextHighlight } from "../../markdown/MarkdownEditor";
import type { AuthorDocumentCellType } from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type { AuthorFileEditorFindMatch } from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type { SendMessagesToVscode } from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type { WebviewRenderState } from "../../../vscode_runtime/webview_commands/webview_render_state";
import type { Cell } from "authordoc/cells/cell";
import type { CellVisitor } from "authordoc/cells/cell_visitor";
import { PART } from "authordoc/cells/part_cell";
import { PlaceCell } from "authordoc/cells/place_cell";
import { opensASection, type CellsInASection } from "authordoc/story_sections";
import type { Document } from "authordoc/storydoc";
import { AuthorFileEditorInsertCellMenu } from "./AuthorFileEditorInsertCellMenu";
import { AuthorFileEditorSuggestion } from "./AuthorFileEditorSuggestion";
import {
    cellFollowing,
    useAuthorFileEditorCellDragAndDrop,
} from "./author_file_editor_cell_drag_and_drop";
import { METADATA_PANE, paneHoldingTheKind } from "./pane_of_cell_kind";

function scopeOf(cell: Cell, nothingOfItsKindFollows: boolean): string {
    const scope =
        cell.kind === PART
            ? "author-file-editor-part-scope"
            : "author-file-editor-chapter-scope";
    return nothingOfItsKindFollows
        ? `${scope} author-file-editor-scope-ends`
        : scope;
}

interface AuthorFileEditorCellListProps {
    pane: string;
    list: RefObject<HTMLUListElement | null>;
    renderState: WebviewRenderState;
    authorDocument: Document;
    sections: CellsInASection<Cell>[];
    cellTypes: AuthorDocumentCellType[];
    cellRenderer: CellVisitor<ReactNode>;
    cellCommands: WebviewAuthorDocumentCommandCard[];
    insertCommand: WebviewAuthorDocumentCommandCard | undefined;
    cellKindTheAuthorIsToAdd: string | null;
    storyTextHighlightsByCellId: Map<
        string,
        MarkdownEditorStoryTextHighlight[]
    >;
    findMatchesByCellId: Map<string, AuthorFileEditorFindMatch[]>;
    currentFindMatch: AuthorFileEditorFindMatch | null;
    onStoryTextClicked: (cellId: string, clickedAt: number) => void;
    onStoryTextShownAt: (top: number, bottom: number) => void;
    sendMessagesToVscode: SendMessagesToVscode;
}

export function AuthorFileEditorCellList({
    pane,
    list,
    renderState,
    authorDocument,
    sections,
    cellTypes,
    cellRenderer,
    cellCommands,
    insertCommand,
    cellKindTheAuthorIsToAdd,
    storyTextHighlightsByCellId,
    findMatchesByCellId,
    currentFindMatch,
    onStoryTextClicked,
    onStoryTextShownAt,
    sendMessagesToVscode,
}: AuthorFileEditorCellListProps) {
    const {
        timesTheHostWroteEachCell,
        commands,
        proseErrors,
        storyTextShown,
        cellsBeingWritten,
        wordsInEverySection,
        suggestions,
    } = renderState;
    const { selectTheStoryText } = useAuthorFileEditorSelection();
    const dragAndDrop = useAuthorFileEditorCellDragAndDrop(
        authorDocument,
        sendMessagesToVscode,
    );
    const identifiableCells = useRef<IdentifiableCell[]>([]);
    const addIdentifiableCell = useCallback(
        (identifiableCell: IdentifiableCell | null) => {
            if (identifiableCell === null) {
                return;
            }
            identifiableCells.current.push(identifiableCell);
            return () => {
                identifiableCells.current = identifiableCells.current.filter(
                    (added) => added !== identifiableCell,
                );
            };
        },
        [],
    );
    useEffect(() => {
        const listElement = list.current;
        if (listElement === null) {
            return;
        }
        const locateableCells: LocateableCells = {
            containsCell: (cellId) => {
                const cellIds = identifiableCells.current.map(
                    (identifiableCell) => identifiableCell.getCellId(),
                );
                const containsCell = cellIds.includes(cellId);
                return containsCell;
            },
        };
        const scrollable: Scrollable = {
            locationOnScreen: () => {
                const listOnScreen = listElement.getBoundingClientRect();
                return listOnScreen.top;
            },
            scrollBy: (distance) => {
                listElement.scrollTop += distance;
            },
        };
        CellZoomController.registerLocateableCells(pane, locateableCells);
        CellZoomController.registerScrollable(pane, scrollable);
        return () => {
            CellZoomController.unregisterLocateableCells(pane);
            CellZoomController.unregisterScrollable(pane);
        };
    }, [pane, list]);
    const topLevelPlaceIds = useMemo(() => {
        const topLevelPlaces = authorDocument.places();
        const ids = topLevelPlaces.map((place) => place.uniqueId);
        return new Set(ids);
    }, [authorDocument]);
    const cellIdsWithASuggestion = useMemo(() => {
        const cellIds = suggestions.map((suggestion) => suggestion.cellId);
        return new Set(cellIds);
    }, [suggestions]);

    function insertCellMenu(
        insertBeforeCellId: string | null,
        paneOfTheMenu: string,
        cellKindHighlighted: string | null = null,
    ): ReactNode {
        const cellTypesInThePane = cellTypes.filter(
            (cellType) =>
                paneHoldingTheKind(cellType.cellKind) === paneOfTheMenu,
        );
        if (cellTypesInThePane.length === 0) {
            return null;
        }
        return (
            <AuthorFileEditorInsertCellMenu
                insertCommand={insertCommand}
                cellTypes={cellTypesInThePane}
                cellKindHighlighted={cellKindHighlighted}
                insertBeforeCellId={insertBeforeCellId}
                sendMessagesToVscode={sendMessagesToVscode}
            />
        );
    }

    function gapBefore(
        beforeCellId: string | null,
        paneOfTheGap: string,
        placeHoldingTheGap: PlaceCell | null,
        cellKindHighlighted: string | null = null,
    ): ReactNode {
        const dropZone = dragAndDrop.dropIntoTheGap(
            beforeCellId,
            paneOfTheGap,
            placeHoldingTheGap,
        );
        return (
            <div
                className={
                    dropZone.isAimedAt
                        ? "author-file-editor-cell-drop-zone author-file-editor-cell-drop-zone-aimed-at"
                        : "author-file-editor-cell-drop-zone"
                }
                {...dropZone.handlers}
            >
                {placeHoldingTheGap === null
                    ? insertCellMenu(
                          beforeCellId,
                          paneOfTheGap,
                          cellKindHighlighted,
                      )
                    : null}
            </div>
        );
    }

    function classNameOfTheCellOnThePage(
        cell: Cell,
        isAimedAt: boolean,
    ): string | undefined {
        const classNames = [
            cell.folded ? "author-file-editor-cell-folded" : null,
            isAimedAt ? "author-file-editor-cell-drop-zone-aimed-at" : null,
        ];
        const classNamesGiven = classNames.filter(
            (className) => className !== null,
        );
        return classNamesGiven.length === 0
            ? undefined
            : classNamesGiven.join(" ");
    }

    function cellWithItsSuggestion(
        cell: Cell,
        cellShown: ReactNode,
    ): ReactNode {
        if (!cellIdsWithASuggestion.has(cell.uniqueId)) {
            return cellShown;
        }
        return (
            <AuthorFileEditorSuggestion
                cellId={cell.uniqueId}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                {cellShown}
            </AuthorFileEditorSuggestion>
        );
    }

    function cellWithItsState(cell: Cell, cellDrawn: ReactNode): ReactNode {
        return (
            <AuthorFileEditorCellState
                ref={addIdentifiableCell}
                cellCommands={cellCommands}
                runCommand={commands.find(
                    (command) => command.runsCellsOfKind === cell.kind,
                )}
                cellId={cell.uniqueId}
                cellIsFolded={cell.folded}
                timesTheHostWroteIt={
                    timesTheHostWroteEachCell[cell.uniqueId] ?? 0
                }
                proseErrors={proseErrors.filter(
                    (proseError) =>
                        proseError.cellId === cell.uniqueId &&
                        proseError.isVisible,
                )}
                storyTextHighlights={storyTextHighlightsByCellId.get(
                    cell.uniqueId,
                )}
                storyTextShown={
                    storyTextShown?.cellId === cell.uniqueId
                        ? storyTextShown
                        : undefined
                }
                onStoryTextClicked={(clickedAt) =>
                    onStoryTextClicked(cell.uniqueId, clickedAt)
                }
                onStoryTextShownAt={onStoryTextShownAt}
                findMatches={findMatchesByCellId.get(cell.uniqueId)}
                currentFindMatch={
                    currentFindMatch?.cellId === cell.uniqueId
                        ? currentFindMatch
                        : null
                }
                howFarTheCellHasBeenWritten={cellsBeingWritten[cell.uniqueId]}
                wordsInTheSection={wordsInEverySection[cell.uniqueId]}
                onStoryTextSelected={(selectedFrom, selectedTo) =>
                    selectTheStoryText(
                        selectedFrom === selectedTo
                            ? null
                            : {
                                  cellId: cell.uniqueId,
                                  startCharacterOffsetInCell: selectedFrom,
                                  endCharacterOffsetInCell: selectedTo,
                              },
                    )
                }
                onDragStarted={(event) =>
                    dragAndDrop.startDraggingTheCell(cell, event)
                }
                onDragEnded={dragAndDrop.stopDraggingTheCell}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                {cellDrawn}
            </AuthorFileEditorCellState>
        );
    }

    function placesWithinThePlace(place: PlaceCell): ReactNode {
        const within = place.children(authorDocument);
        if (within.length === 0 || place.folded) {
            return null;
        }
        const lastWithin = within[within.length - 1];
        const whatFollowsTheScope = cellFollowing(authorDocument, lastWithin);
        return (
            <ul className="author-file-editor-place-scope">
                <li>{gapBefore(within[0].uniqueId, METADATA_PANE, place)}</li>
                {within.map((nested, nestedIndex) => {
                    const nestedDrawn = nested.accept<ReactNode>(cellRenderer);
                    const nestedShown = cellWithItsState(nested, nestedDrawn);
                    const whatFollowsIt =
                        within[nestedIndex + 1]?.uniqueId ??
                        whatFollowsTheScope;
                    const dropZone = dragAndDrop.dropOntoTheCell(nested);
                    return (
                        <li
                            key={nested.uniqueId}
                            data-cell-id={nested.uniqueId}
                            className={classNameOfTheCellOnThePage(
                                nested,
                                dropZone.isAimedAt,
                            )}
                            {...dropZone.handlers}
                        >
                            {cellWithItsSuggestion(nested, nestedShown)}
                            {placesWithinThePlace(nested)}
                            {gapBefore(whatFollowsIt, METADATA_PANE, place)}
                        </li>
                    );
                })}
            </ul>
        );
    }

    function cellsInScope(
        sectionsInScope: CellsInASection<Cell>[],
        whatFollowsTheScope: string | null,
        scopeClassName?: string,
    ): ReactNode {
        const sectionsInThePane = sectionsInScope.filter(
            (section) => paneHoldingTheKind(section.cell.kind) === pane,
        );
        return (
            <ul
                className={scopeClassName}
                ref={scopeClassName === undefined ? list : undefined}
            >
                <li>
                    {gapBefore(
                        sectionsInThePane[0]?.cell.uniqueId ??
                            whatFollowsTheScope,
                        pane,
                        null,
                        scopeClassName === undefined
                            ? cellKindTheAuthorIsToAdd
                            : null,
                    )}
                </li>
                {sectionsInScope.map((section, sectionIndex) => {
                    const cell = section.cell;
                    const whatFollowsTheSection =
                        sectionsInScope[sectionIndex + 1]?.cell.uniqueId ??
                        whatFollowsTheScope;
                    if (
                        !sectionsInThePane.includes(section) ||
                        (cell instanceof PlaceCell &&
                            !topLevelPlaceIds.has(cell.uniqueId))
                    ) {
                        return null;
                    }
                    const cellDrawn = cell.accept<ReactNode>(cellRenderer);
                    if (cellDrawn === null) {
                        return null;
                    }
                    const cellShown = cellWithItsState(cell, cellDrawn);
                    const dropZone = dragAndDrop.dropOntoTheCell(cell);
                    return (
                        <li
                            key={cell.uniqueId}
                            data-cell-id={cell.uniqueId}
                            className={classNameOfTheCellOnThePage(
                                cell,
                                dropZone.isAimedAt,
                            )}
                            {...dropZone.handlers}
                        >
                            {cellWithItsSuggestion(cell, cellShown)}
                            {cell instanceof PlaceCell
                                ? placesWithinThePlace(cell)
                                : null}
                            {opensASection(cell.kind) && !cell.folded
                                ? cellsInScope(
                                      section.within,
                                      whatFollowsTheSection,
                                      scopeOf(
                                          cell,
                                          !sectionsInScope
                                              .slice(sectionIndex + 1)
                                              .some(
                                                  (following) =>
                                                      following.cell.kind ===
                                                      cell.kind,
                                              ),
                                      ),
                                  )
                                : gapBefore(whatFollowsTheSection, pane, null)}
                        </li>
                    );
                })}
            </ul>
        );
    }

    return cellsInScope(sections, null);
}
