import * as React from "react";
import * as AuthorFileEditorCell from "../AuthorFileEditorCell";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";
import * as ComponentZoomController from "../../view_controllers/component_zoom_controller";
import * as MultiEditorRenderTextLocator from "../../markdown/MultiEditorRenderTextLocator";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type * as FindInTheDocument from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as WebviewRenderState from "../../../vscode_runtime/webview_render_state";
import type * as Cell from "authordoc/storydoc/cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as Parser from "authordoc/storydoc/parser";
import * as TopLevelPlacesIterator from "authordoc/iterators/top_level_places_iterator";
import * as StorySections from "authordoc/story_sections";
import type * as Storydoc from "authordoc/storydoc";
import type * as EditorCanvas from "../canvas/EditorCanvas";
import * as CellContextMenu from "./CellContextMenu";
import * as CellSuggestionReviewMenu from "./CellSuggestionReviewMenu";
import * as AuthorFileEditorCellDragAndDrop from "../canvas/author_file_editor_cell_drag_and_drop";
import * as AuthorFileEditorStoryAnnotations from "../canvas/author_file_editor_story_annotations";
import * as PaneOfCellKind from "../canvas/pane_of_cell_kind";

function scopeOf(cell: Cell.Cell, nothingOfItsKindFollows: boolean): string {
    const scope =
        cell instanceof PartCell.PartCell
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
    sections: StorySections.Section<Cell.Cell>[];
    cellTypes: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    cellRenderer: EditorCanvas.CellRenderer;
    cellCommands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    insertCommand:
        | AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard
        | undefined;
    cellKindTheAuthorIsToAdd: string | null;
    findMatchesByCellId: Map<
        string,
        FindInTheDocument.AuthorFileEditorFindMatch[]
    >;
    currentFindMatch: FindInTheDocument.AuthorFileEditorFindMatch | null;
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
    findMatchesByCellId,
    currentFindMatch,
    sendMessagesToVscode,
}: AuthorFileEditorCellListProps) {
    const {
        timesTheHostWroteEachCell,
        commands,
        proseErrors,
        cellsBeingWritten,
        wordsInEverySection,
    } = renderState;
    const { selectTheStoryText } =
        AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const { storyTextHighlightsByCellId, selectThePassagesClicked } =
        AuthorFileEditorStoryAnnotations.useAuthorFileEditorStoryAnnotations(
            authorDocument,
        );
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
    const renderTextLocator =
        MultiEditorRenderTextLocator.useMultiEditorRenderTextLocator();
    React.useEffect(() => {
        const listElement = list.current;
        if (listElement === null) {
            return;
        }
        const locateableCells: ComponentZoomController.LocateableComponent = {
            locationOfRenderedComponent: (cellId) => {
                const listItem = listItems.current.get(cellId) ?? null;
                if (listItem === null) {
                    return null;
                }
                const listItemOnScreen = listItem.getBoundingClientRect();
                return listItemOnScreen.top;
            },
        };
        const locateableText: ComponentZoomController.LocateableText = {
            locationOfRenderedText: (editorId, from, to) => {
                const textOnScreen = renderTextLocator.locationOfRenderedText(
                    editorId,
                    from,
                    to,
                );
                if (textOnScreen === null) {
                    return null;
                }
                return textOnScreen.startsAt.top;
            },
        };
        const scrollable: ComponentZoomController.Scrollable = {
            locationOnScreen: () => {
                const listOnScreen = listElement.getBoundingClientRect();
                return listOnScreen.top;
            },
            scrollBy: (distance) => {
                listElement.scrollTop += distance;
            },
        };
        ComponentZoomController.ComponentZoomController.registerLocateableCells(
            pane,
            locateableCells,
        );
        ComponentZoomController.ComponentZoomController.registerLocateableText(
            pane,
            locateableText,
        );
        ComponentZoomController.ComponentZoomController.registerScrollable(
            pane,
            scrollable,
        );
        return () => {
            ComponentZoomController.ComponentZoomController.unregisterLocateableCells(
                pane,
            );
            ComponentZoomController.ComponentZoomController.unregisterLocateableText(
                pane,
            );
            ComponentZoomController.ComponentZoomController.unregisterScrollable(
                pane,
            );
        };
    }, [pane, list, renderTextLocator]);
    const topLevelPlaceIds = React.useMemo(() => {
        const topLevelPlaces =
            new TopLevelPlacesIterator.TopLevelPlacesIterator(authorDocument);
        const ids = Array.from(topLevelPlaces, (place) => place.uniqueId);
        return new Set(ids);
    }, [authorDocument]);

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
            <CellContextMenu.CellContextMenu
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
            cell.getFolded() ? "author-file-editor-cell-folded" : null,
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
        if (!cell.hasSuggestion()) {
            return cellShown;
        }
        return (
            <CellSuggestionReviewMenu.CellSuggestionReviewMenu
                cellId={cell.uniqueId}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                {cellShown}
            </CellSuggestionReviewMenu.CellSuggestionReviewMenu>
        );
    }

    function cellWithItsState(
        cell: Cell.Cell,
        cellDrawn: React.ReactNode,
    ): React.ReactNode {
        const cellAsWritten = cell.serialize();
        const cellKind = Parser.deserializeKind(cellAsWritten);
        return (
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={cellCommands}
                runCommand={commands.find(
                    (command) => command.runsCellsOfKind === cellKind,
                )}
                cellId={cell.uniqueId}
                cellIsFolded={cell.getFolded()}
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
                    selectThePassagesClicked(cell.uniqueId, clickedAt)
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
        if (within.length === 0 || place.getFolded()) {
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
                    const nestedDrawn = cellRenderer.render(nested);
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
        sectionsInScope: StorySections.Section<Cell.Cell>[],
        whatFollowsTheScope: string | null,
        scopeClassName?: string,
    ): React.ReactNode {
        const kindsInScope = sectionsInScope.map((section) => {
            const cellAsWritten = section.cell.serialize();
            return Parser.deserializeKind(cellAsWritten);
        });
        const sectionsInThePane = sectionsInScope.filter(
            (_section, sectionIndex) =>
                PaneOfCellKind.paneHoldingTheKind(
                    kindsInScope[sectionIndex],
                ) === pane,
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
                    const cellKind = kindsInScope[sectionIndex];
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
                    const cellDrawn = cellRenderer.render(cell);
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
                            {StorySections.isSectionStart(cellKind) &&
                            !cell.getFolded()
                                ? cellsInScope(
                                      section.subsections,
                                      whatFollowsTheSection,
                                      scopeOf(
                                          cell,
                                          !kindsInScope
                                              .slice(sectionIndex + 1)
                                              .includes(cellKind),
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
