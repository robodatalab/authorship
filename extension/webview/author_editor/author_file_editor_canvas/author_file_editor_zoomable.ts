import { useImperativeHandle } from "react";
import type { RefObject } from "react";
import { authorFileEditorZoomable } from "../../controllers/zoomable";
import type { ComponentWithCellTextLocation } from "../../markdown/MarkdownEditor";

export function useAuthorFileEditorZoomable(
    cellsOnThePage: RefObject<HTMLUListElement | null>,
    metadataOnThePage: RefObject<HTMLUListElement | null>,
    markdownEditorMediator: RefObject<ComponentWithCellTextLocation | null>,
): void {
    function findListOfCell(cellId: string): HTMLUListElement | undefined {
        const lists = [cellsOnThePage.current, metadataOnThePage.current];
        const list = lists.find((candidate) => {
            const cell = candidate?.querySelector(
                `li[data-cell-id="${cellId}"]`,
            );
            return cell != null;
        });
        return list ?? undefined;
    }

    useImperativeHandle(
        authorFileEditorZoomable,
        () => ({
            locationOfRenderedText: (cellId, from, to) => {
                const list = findListOfCell(cellId);
                const text =
                    markdownEditorMediator.current?.locationOfRenderedText(
                        cellId,
                        from,
                        to,
                    );
                if (!list || !text) {
                    return undefined;
                }
                const listRendered = list.getBoundingClientRect();
                return text.startsAt.top - listRendered.top + list.scrollTop;
            },
            sliderLocation: (cellId) => {
                const list = findListOfCell(cellId);
                return list?.scrollTop;
            },
            moveSlider: (cellId, distance) => {
                const list = findListOfCell(cellId);
                if (list) {
                    list.scrollTop += distance;
                }
            },
        }),
        [],
    );
}
