import * as React from "react";
import type * as Cell from "authordoc/cells/cell";
import type * as StorySections from "authordoc/story_sections";

function theInnermostCellInView(
    sections: StorySections.CellsInASection<Cell.Cell>[],
    cellIdsInView: Set<string>,
): string | undefined {
    const first = sections.find((section) =>
        cellIdsInView.has(section.cell.uniqueId),
    );
    if (!first) {
        return undefined;
    }
    return (
        theInnermostCellInView(first.within, cellIdsInView) ??
        first.cell.uniqueId
    );
}

export function useAuthorFileEditorCellInView(
    cellsOnThePage: React.RefObject<HTMLUListElement | null>,
    sections: StorySections.CellsInASection<Cell.Cell>[],
): string | undefined {
    const [cellIdInView, setCellIdInView] = React.useState<string>();

    React.useEffect(() => {
        const scrolled = cellsOnThePage.current;
        if (!scrolled) {
            return;
        }
        const cellIdsInView = new Set<string>();
        const watching = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const cellId = (entry.target as HTMLElement).dataset.cellId;
                    if (!cellId) {
                        continue;
                    }
                    if (entry.isIntersecting) {
                        cellIdsInView.add(cellId);
                    } else {
                        cellIdsInView.delete(cellId);
                    }
                }
                const inView = theInnermostCellInView(sections, cellIdsInView);
                if (inView) {
                    setCellIdInView(inView);
                }
            },
            { root: scrolled },
        );
        for (const drawn of scrolled.querySelectorAll("li[data-cell-id]")) {
            watching.observe(drawn);
        }
        return () => watching.disconnect();
    }, [sections]);

    return cellIdInView;
}
