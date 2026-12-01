import * as React from "react";
import * as AuthorFileEditorCell from "../AuthorFileEditorCell";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";
import * as CellZoomController from "../../controllers/cell_zoom_controller";
import type * as MarkdownEditor from "../../markdown/MarkdownEditor";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type * as FindInTheDocument from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as WebviewRenderState from "../../../vscode_runtime/webview_commands/webview_render_state";
import type * as Cell from "authordoc/cells/cell";
import type * as CellVisitor from "authordoc/cells/cell_visitor";
import * as PartCell from "authordoc/cells/part_cell";
import * as PlaceCell from "authordoc/cells/place_cell";
import * as StorySections from "authordoc/story_sections";
import type * as Storydoc from "authordoc/storydoc";
import * as AuthorFileEditorInsertCellMenu from "./AuthorFileEditorInsertCellMenu";
import * as AuthorFileEditorSuggestion from "./AuthorFileEditorSuggestion";
import * as AuthorFileEditorCellDragAndDrop from "./author_file_editor_cell_drag_and_drop";
import * as PaneOfCellKind from "./pane_of_cell_kind";

function scopeOf(cell: Cell.Cell, nothingOfItsKindFollows: boolean): string {
    const scope =
        cell.kind === PartCell.PART
            ? "author-file-editor-part-scope"
            : "author-file-editor-chapter-scope";
    return nothingOfItsKindFollows
        ? `${scope} author-file-editor-scope-ends`
        : scope;
}

interface AuthorFileEditorCellListProps {
    pane: string;
    list: React.RefObject<HTMLUListElement | null>;
    renderState: WebviewRenderState.WebviewRenderState;
    authorDocument: Storydoc.Document;
    sections: StorySections.CellsInASection<Cell.Cell>[];
    cellTypes: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    cellRenderer: CellVisitor.CellVisitor<React.ReactNode>;
    cellCommands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    insertCommand:
        | AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard
        | undefined;
    cellKindTheAuthorIsToAdd: string | null;
    storyTextHighlightsByCellId: Map<
        string,
        MarkdownEditor.MarkdownEditorStoryTextHighlight[]
    >;
    findMatchesByCellId: Map<
        string,
        FindInTheDocument.AuthorFileEditorFindMatch[]
    >;
    currentFindMatch: FindInTheDocument.AuthorFileEditorFindMatch | null;
    onStoryTextClicked: (cellId: string, clickedAt: number) => void;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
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
    sendMessagesToVscode,
}: AuthorFileEditorCellListProps) {
    const {
        timesTheHostWroteEachCell,
        commands,
        proseErrors,
        cellsBeingWritten,
        wordsInEverySection,
        suggestions,
    } = renderState;
    const { selectTheStoryText } =
        AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const dragAndDrop =
        AuthorFileEditorCellDragAndDrop.useAuthorFileEditorCellDragAndDrop(
            authorDocument,
            sendMessagesToVscode,
        );
    const listItems = React.useRef(new Map<string, HTMLLIElement>());
    function addListItem(cellId: string, listItem: HTMLLIElement | null) {
        if (listItem === null) {
            return;
        }
        listItems.current.set(cellId, listItem);
        return () => {
            listItems.current.delete(cellId);
        };
    }
    React.useEffect(() => {
        const listElement = list.current;
        if (listElement === null) {
            return;
        }
        const locateableCells: CellZoomController.LocateableCells = {
            locationOfRenderedCell: (cellId) => {
                const listItem = listItems.current.get(cellId) ?? null;
                if (listItem === null) {
                    return null;
                }
                const listItemOnScreen = listItem.getBoundingClientRect();
                return listItemOnScreen.top;
            },
        };
        const scrollable: CellZoomController.Scrollable = {
            locationOnScreen: () => {
                const listOnScreen = listElement.getBoundingClientRect();
                return listOnScreen.top;
            },
            scrollBy: (distance) => {
                listElement.scrollTop += distance;
            },
        };
        CellZoomController.CellZoomController.registerLocateableCells(
            pane,
            locateableCells,
        );
        CellZoomController.CellZoomController.registerScrollable(
            pane,
            scrollable,
        );
        return () => {
            CellZoomController.CellZoomController.unregisterLocateableCells(
                pane,
            );
            CellZoomController.CellZoomController.unregisterScrollable(pane);
        };
    }, [pane, list]);
    const topLevelPlaceIds = React.useMemo(() => {
        const topLevelPlaces = authorDocument.places();
        const ids = topLevelPlaces.map((place) => place.uniqueId);
        return new Set(ids);
    }, [authorDocument]);
    const cellIdsWithASuggestion = React.useMemo(() => {
        const cellIds = suggestions.map((suggestion) => suggestion.cellId);
        return new Set(cellIds);
    }, [suggestions]);

    function insertCellMenu(
        insertBeforeCellId: string | null,
        paneOfTheMenu: string,
        cellKindHighlighted: string | null = null,
    ): React.ReactNode {
        const cellTypesInThePane = cellTypes.filter(
            (cellType) =>
                PaneOfCellKind.paneHoldingTheKind(cellType.cellKind) ===
                paneOfTheMenu,
        );
        if (cellTypesInThePane.length === 0) {
            return null;
        }
        return (
            <AuthorFileEditorInsertCellMenu.AuthorFileEditorInsertCellMenu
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
        placeHoldingTheGap: PlaceCell.PlaceCell | null,
        cellKindHighlighted: string | null = null,
    ): React.ReactNode {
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
        cell: Cell.Cell,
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
        cell: Cell.Cell,
        cellShown: React.ReactNode,
    ): React.ReactNode {
        if (!cellIdsWithASuggestion.has(cell.uniqueId)) {
            return cellShown;
        }
        return (
            <AuthorFileEditorSuggestion.AuthorFileEditorSuggestion
                cellId={cell.uniqueId}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                {cellShown}
            </AuthorFileEditorSuggestion.AuthorFileEditorSuggestion>
        );
    }

    function cellWithItsState(
        cell: Cell.Cell,
        cellDrawn: React.ReactNode,
    ): React.ReactNode {
        return (
            <AuthorFileEditorCell.AuthorFileEditorCellState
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
                onStoryTextClicked={(clickedAt) =>
                    onStoryTextClicked(cell.uniqueId, clickedAt)
                }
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
            </AuthorFileEditorCell.AuthorFileEditorCellState>
        );
    }

    function placesWithinThePlace(place: PlaceCell.PlaceCell): React.ReactNode {
        const within = place.children(authorDocument);
        if (within.length === 0 || place.folded) {
            return null;
        }
        const lastWithin = within[within.length - 1];
        const whatFollowsTheScope =
            AuthorFileEditorCellDragAndDrop.cellFollowing(
                authorDocument,
                lastWithin,
            );
        return (
            <ul className="author-file-editor-place-scope">
                <li>
                    {gapBefore(
                        within[0].uniqueId,
                        PaneOfCellKind.METADATA_PANE,
                        place,
                    )}
                </li>
                {within.map((nested, nestedIndex) => {
                    const nestedDrawn =
                        nested.accept<React.ReactNode>(cellRenderer);
                    const nestedShown = cellWithItsState(nested, nestedDrawn);
                    const whatFollowsIt =
                        within[nestedIndex + 1]?.uniqueId ??
                        whatFollowsTheScope;
                    const dropZone = dragAndDrop.dropOntoTheCell(nested);
                    return (
                        <li
                            key={nested.uniqueId}
                            ref={(listItem) =>
                                addListItem(nested.uniqueId, listItem)
                            }
                            data-cell-id={nested.uniqueId}
                            className={classNameOfTheCellOnThePage(
                                nested,
                                dropZone.isAimedAt,
                            )}
                            {...dropZone.handlers}
                        >
                            {cellWithItsSuggestion(nested, nestedShown)}
                            {placesWithinThePlace(nested)}
                            {gapBefore(
                                whatFollowsIt,
                                PaneOfCellKind.METADATA_PANE,
                                place,
                            )}
                        </li>
                    );
                })}
            </ul>
        );
    }

    function cellsInScope(
        sectionsInScope: StorySections.CellsInASection<Cell.Cell>[],
        whatFollowsTheScope: string | null,
        scopeClassName?: string,
    ): React.ReactNode {
        const sectionsInThePane = sectionsInScope.filter(
            (section) =>
                PaneOfCellKind.paneHoldingTheKind(section.cell.kind) === pane,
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
                        (cell instanceof PlaceCell.PlaceCell &&
                            !topLevelPlaceIds.has(cell.uniqueId))
                    ) {
                        return null;
                    }
                    const cellDrawn =
                        cell.accept<React.ReactNode>(cellRenderer);
                    if (cellDrawn === null) {
                        return null;
                    }
                    const cellShown = cellWithItsState(cell, cellDrawn);
                    const dropZone = dragAndDrop.dropOntoTheCell(cell);
                    return (
                        <li
                            key={cell.uniqueId}
                            ref={(listItem) =>
                                addListItem(cell.uniqueId, listItem)
                            }
                            data-cell-id={cell.uniqueId}
                            className={classNameOfTheCellOnThePage(
                                cell,
                                dropZone.isAimedAt,
                            )}
                            {...dropZone.handlers}
                        >
                            {cellWithItsSuggestion(cell, cellShown)}
                            {cell instanceof PlaceCell.PlaceCell
                                ? placesWithinThePlace(cell)
                                : null}
                            {StorySections.opensASection(cell.kind) &&
                            !cell.folded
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
