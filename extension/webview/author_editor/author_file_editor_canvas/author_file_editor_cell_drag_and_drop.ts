import { useState } from "react";
import type { DragEvent, HTMLAttributes } from "react";
import type { Cell } from "authordoc/cells/cell";
import { PlaceCell } from "authordoc/cells/place_cell";
import type { Document } from "authordoc/storydoc";
import {
    invokeAuthorDocumentCommand,
    type SendMessagesToVscode,
} from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import { paneHoldingTheKind } from "./pane_of_cell_kind";

const CELL_DRAGGED = "application/x-authorship-cell";

type DropZoneHandlers = Pick<
    HTMLAttributes<HTMLElement>,
    "onDragOver" | "onDragLeave" | "onDrop"
>;

interface DropZone {
    isAimedAt: boolean;
    handlers: DropZoneHandlers;
}

function canBeMovedInto(
    place: PlaceCell,
    around: PlaceCell,
    story: Document,
): boolean {
    const aroundTheAround = around.ancestors(story);
    const aroundLiesWithinThePlace = aroundTheAround.some(
        (outer) => outer.uniqueId === place.uniqueId,
    );
    return around.uniqueId !== place.uniqueId && !aroundLiesWithinThePlace;
}

export function cellFollowing(
    authorDocument: Document,
    cell: Cell,
): string | null {
    const standsAt = authorDocument.cells.findIndex(
        (inTheStory) => inTheStory.uniqueId === cell.uniqueId,
    );
    const following = authorDocument.cells[standsAt + 1];
    return following?.uniqueId ?? null;
}

export function useAuthorFileEditorCellDragAndDrop(
    authorDocument: Document,
    sendMessagesToVscode: SendMessagesToVscode,
) {
    const [cellIdDragged, dragTheCell] = useState<string | null>(null);
    const [dropAimedAt, aimTheDrop] = useState<string | null>(null);
    const cellDragged =
        cellIdDragged === null
            ? undefined
            : authorDocument.cellWithId(cellIdDragged);

    function startDraggingTheCell(
        cell: Cell,
        event: DragEvent<HTMLElement>,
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
        placeHoldingIt: PlaceCell | null,
    ): void {
        if (cellDragged instanceof PlaceCell) {
            invokeAuthorDocumentCommand(sendMessagesToVscode, "movePlace", {
                placeCellId: cellDragged.uniqueId,
                beforeCellId,
                parentCellId: placeHoldingIt?.uniqueId ?? "",
            });
            return;
        }
        invokeAuthorDocumentCommand(sendMessagesToVscode, "moveCell", {
            cellId: cellIdDragged,
            beforeCellId,
        });
    }

    function dropIntoTheGap(
        beforeCellId: string | null,
        pane: string,
        placeHoldingTheGap: PlaceCell | null,
    ): DropZone {
        const aimedAt = `${pane}>${placeHoldingTheGap?.uniqueId ?? ""}>${beforeCellId ?? ""}`;
        const draggedWithinItsPane =
            cellDragged !== undefined &&
            paneHoldingTheKind(cellDragged.kind) === pane;
        const landsHere =
            placeHoldingTheGap === null
                ? draggedWithinItsPane
                : cellDragged instanceof PlaceCell &&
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

    function dropOntoTheCell(cell: Cell): DropZone {
        const isAimedAt = dropAimedAt === cell.uniqueId;
        if (!(cell instanceof PlaceCell)) {
            return { isAimedAt, handlers: {} };
        }
        const landsHere =
            cellDragged instanceof PlaceCell &&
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
