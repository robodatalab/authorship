import * as PanelActionExecutor from "./panel_action_executor";

export interface Scrollable {
    locationOnScreen(): number;
    scrollBy(distance: number): void;
}

export interface LocateableCells {
    locationOfRenderedCell(cellId: string): number | null;
}

export interface LocateableText {
    locationOfRenderedText(
        editorId: string,
        from: number,
        to: number,
    ): number | null;
}

interface RenderTreeRoot {
    locateableCells: LocateableCells | null;
    locateableText: LocateableText | null;
    scrollable: Scrollable | null;
}

export class CellZoomController {
    private static instance: CellZoomController | null = null;
    private renderTrees: Map<string, RenderTreeRoot> = new Map<
        string,
        RenderTreeRoot
    >();

    private constructor(
        private readonly panelActionExecutor: PanelActionExecutor.PanelActionExecutor,
    ) {}

    private static getInstance(): CellZoomController {
        if (CellZoomController.instance === null) {
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            CellZoomController.instance = new CellZoomController(
                panelActionExecutor,
            );
        }
        return CellZoomController.instance;
    }

    private tryAddRenderTree(treeId: string): RenderTreeRoot {
        let renderTree = this.renderTrees.get(treeId) ?? null;
        if (renderTree === null) {
            renderTree = {
                locateableCells: null,
                locateableText: null,
                scrollable: null,
            };
            this.renderTrees.set(treeId, renderTree);
        }

        return renderTree;
    }

    static registerLocateableCells(treeId: string, i: LocateableCells): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.locateableCells = i;
    }

    static unregisterLocateableCells(treeId: string): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.locateableCells = null;
    }

    static registerLocateableText(treeId: string, i: LocateableText): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.locateableText = i;
    }

    static unregisterLocateableText(treeId: string): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.locateableText = null;
    }

    static registerScrollable(treeId: string, i: Scrollable): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.scrollable = i;
    }

    static unregisterScrollable(treeId: string): void {
        const cellZoomController = CellZoomController.getInstance();
        const renderTree = cellZoomController.tryAddRenderTree(treeId);
        renderTree.scrollable = null;
    }

    private findRenderTree(cellId: string): RenderTreeRoot | null {
        const registeredRenderTrees = this.renderTrees.values();
        const renderTrees = Array.from(registeredRenderTrees);
        const renderTree =
            renderTrees.find(
                (registered) =>
                    registered.locateableCells !== null &&
                    registered.locateableCells.locationOfRenderedCell(
                        cellId,
                    ) !== null,
            ) ?? null;

        return renderTree;
    }

    static zoomOnCell(cellId: string): void {
        const cellZoomController = CellZoomController.getInstance();

        cellZoomController.panelActionExecutor.execute(
            () => {
                const renderTree = cellZoomController.findRenderTree(cellId);
                if (renderTree === null) {
                    return null;
                }
                const { locateableCells, scrollable } = renderTree;
                if (locateableCells === null || scrollable === null) {
                    return null;
                }
                const cellLocation =
                    locateableCells.locationOfRenderedCell(cellId);
                if (cellLocation === null) {
                    return null;
                }
                const scrollableLocation = scrollable.locationOnScreen();
                return {
                    scrollable,
                    distance: cellLocation - scrollableLocation,
                };
            },
            (zoom) => {
                zoom.scrollable.scrollBy(zoom.distance);
            },
        );
    }

    static zoomOnCellText(cellId: string, from: number, to: number): void {
        const cellZoomController = CellZoomController.getInstance();

        cellZoomController.panelActionExecutor.execute(
            () => {
                const renderTree = cellZoomController.findRenderTree(cellId);
                if (renderTree === null) {
                    return null;
                }
                const { locateableCells, locateableText, scrollable } =
                    renderTree;
                if (locateableCells === null || scrollable === null) {
                    return null;
                }
                const textLocation =
                    locateableText === null
                        ? null
                        : locateableText.locationOfRenderedText(
                              cellId,
                              from,
                              to,
                          );
                const location =
                    textLocation ??
                    locateableCells.locationOfRenderedCell(cellId);
                if (location === null) {
                    return null;
                }
                const scrollableLocation = scrollable.locationOnScreen();
                return {
                    scrollable,
                    distance: location - scrollableLocation,
                };
            },
            (zoom) => {
                zoom.scrollable.scrollBy(zoom.distance);
            },
        );
    }
}
