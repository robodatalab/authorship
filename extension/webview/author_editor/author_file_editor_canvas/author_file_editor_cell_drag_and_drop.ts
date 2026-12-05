import * as React from "react";
import type * as Cell from "authordoc/storydoc/cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as Parser from "authordoc/storydoc/parser";
import type * as Storydoc from "authordoc/storydoc";
import * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as PaneOfCellKind from "./pane_of_cell_kind";

const CELL_DRAGGED = "application/x-authorship-cell";

type DropZoneHandlers = Pick<
    React.HTMLAttributes<HTMLElement>,
    "onDragOver" | "onDragLeave" | "onDrop"
>;

interface DropZone {
    isAimedAt: boolean;
    handlers: DropZoneHandlers;
}

function canBeMovedInto(
    place: PlaceCell.PlaceCell,
    around: PlaceCell.PlaceCell,
    story: Storydoc.Document,
): boolean {
    const aroundTheAround = around.ancestors(story);
    const aroundLiesWithinThePlace = aroundTheAround.some(
        (outer) => outer.uniqueId === place.uniqueId,
    );
    return around.uniqueId !== place.uniqueId && !aroundLiesWithinThePlace;
}

export function cellFollowing(
    authorDocument: Storydoc.Document,
    cell: Cell.Cell,
): string | null {
    const standsAt = authorDocument.cells.findIndex(
        (inTheStory) => inTheStory.uniqueId === cell.uniqueId,
    );
    const following = authorDocument.cells[standsAt + 1];
    return following?.uniqueId ?? null;
}

function paneHoldingTheCell(cell: Cell.Cell): string {
    const cellAsWritten = cell.serialize();
    const kind = Parser.deserializeKind(cellAsWritten);
    const pane = PaneOfCellKind.paneHoldingTheKind(kind);
    return pane;
}

export function useAuthorFileEditorCellDragAndDrop(
    authorDocument: Storydoc.Document,
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode,
) {
    const [cellIdDragged, dragTheCell] = React.useState<string | null>(null);
    const [dropAimedAt, aimTheDrop] = React.useState<string | null>(null);
    const cellDragged =
        cellIdDragged === null
            ? undefined
            : authorDocument.cellWithId(cellIdDragged);

    function startDraggingTheCell(
        cell: Cell.Cell,
        event: React.DragEvent<HTMLElement>,
    ): void {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(CELL_DRAGGED, cell.uniqueId);
        dragTheCell(cell.uniqueId);
    }

    function stopDraggingTheCell(): void {
        dragTheCell(null);
        aimTheDrop(null);
    }

    function dropZone(
        aimedAt: string,
        landsHere: boolean,
        land: () => void,
    ): DropZoneHandlers {
        return {
            onDragOver: (event) => {
                if (!landsHere) {
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                event.dataTransfer.dropEffect = "move";
                aimTheDrop(aimedAt);
            },
            onDragLeave: (event) => {
                const leftFor = event.relatedTarget as Node | null;
                if (event.currentTarget.contains(leftFor)) {
                    return;
                }
                aimTheDrop((aimed) => (aimed === aimedAt ? null : aimed));
            },
            onDrop: (event) => {
                if (!landsHere) {
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                land();
                stopDraggingTheCell();
            },
        };
    }

    function moveTheCellDragged(
        beforeCellId: string | null,
        placeHoldingIt: PlaceCell.PlaceCell | null,
    ): void {
        if (cellDragged instanceof PlaceCell.PlaceCell) {
            SendRuntimeCommands.invokeAuthorDocumentCommand(
                sendMessagesToVscode,
                "movePlace",
                {
                    placeCellId: cellDragged.uniqueId,
                    beforeCellId,
                    parentCellId: placeHoldingIt?.uniqueId ?? "",
                },
            );
            return;
        }
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            "moveCell",
            {
                cellId: cellIdDragged,
                beforeCellId,
            },
        );
    }

    function dropIntoTheGap(
        beforeCellId: string | null,
        pane: string,
        placeHoldingTheGap: PlaceCell.PlaceCell | null,
    ): DropZone {
        const aimedAt = `${pane}>${placeHoldingTheGap?.uniqueId ?? ""}>${beforeCellId ?? ""}`;
        const draggedWithinItsPane =
            cellDragged !== undefined &&
            paneHoldingTheCell(cellDragged) === pane;
        const landsHere =
            placeHoldingTheGap === null
                ? draggedWithinItsPane
                : cellDragged instanceof PlaceCell.PlaceCell &&
                  canBeMovedInto(
                      cellDragged,
                      placeHoldingTheGap,
                      authorDocument,
                  );
        const handlers = dropZone(aimedAt, landsHere, () =>
            moveTheCellDragged(beforeCellId, placeHoldingTheGap),
        );
        return { isAimedAt: dropAimedAt === aimedAt, handlers };
    }

    function dropOntoTheCell(cell: Cell.Cell): DropZone {
        const isAimedAt = dropAimedAt === cell.uniqueId;
        if (!(cell instanceof PlaceCell.PlaceCell)) {
            return { isAimedAt, handlers: {} };
        }
        const landsHere =
            cellDragged instanceof PlaceCell.PlaceCell &&
            canBeMovedInto(cellDragged, cell, authorDocument);
        const nestedInIt = cell.children(authorDocument);
        const lastNested = nestedInIt[nestedInIt.length - 1];
        const beforeCellId = cellFollowing(authorDocument, lastNested ?? cell);
        const handlers = dropZone(cell.uniqueId, landsHere, () =>
            moveTheCellDragged(beforeCellId, cell),
        );
        return { isAimedAt, handlers };
    }

    return {
        startDraggingTheCell,
        stopDraggingTheCell,
        dropIntoTheGap,
        dropOntoTheCell,
    };
}
