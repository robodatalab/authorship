import * as PanelActionExecutor from "./panel_action_executor";

export interface Scrollable {
    locationOnScreen(): number;
    scrollBy(distance: number): void;
}

export interface LocateableComponent {
    locationOfRenderedComponent(componentId: string): number | null;
}

export interface LocateableText {
    locationOfRenderedText(
        editorId: string,
        from: number,
        to: number,
    ): number | null;
}

interface RenderTreeRoot {
    locateableComponents: LocateableComponent | null;
    locateableText: LocateableText | null;
    scrollable: Scrollable | null;
}

export class ComponentZoomController {
    private static instance: ComponentZoomController | null = null;
    private renderTrees: Map<string, RenderTreeRoot> = new Map<
        string,
        RenderTreeRoot
    >();

    private constructor(
        private readonly panelActionExecutor: PanelActionExecutor.PanelActionExecutor,
    ) {}

    private static getInstance(): ComponentZoomController {
        if (ComponentZoomController.instance === null) {
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            ComponentZoomController.instance = new ComponentZoomController(
                panelActionExecutor,
            );
        }
        return ComponentZoomController.instance;
    }

    private tryAddRenderTree(treeId: string): RenderTreeRoot {
        let renderTree = this.renderTrees.get(treeId) ?? null;
        if (renderTree === null) {
            renderTree = {
                locateableComponents: null,
                locateableText: null,
                scrollable: null,
            };
            this.renderTrees.set(treeId, renderTree);
        }

        return renderTree;
    }

    static registerlocateableComponents(
        treeId: string,
        i: LocateableComponent,
    ): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.locateableComponents = i;
    }

    static unregisterlocateableComponents(treeId: string): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.locateableComponents = null;
    }

    static registerLocateableText(treeId: string, i: LocateableText): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.locateableText = i;
    }

    static unregisterLocateableText(treeId: string): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.locateableText = null;
    }

    static registerScrollable(treeId: string, i: Scrollable): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.scrollable = i;
    }

    static unregisterScrollable(treeId: string): void {
        const zoomController = ComponentZoomController.getInstance();
        const renderTree = zoomController.tryAddRenderTree(treeId);
        renderTree.scrollable = null;
    }

    private findRenderTree(componentId: string): RenderTreeRoot | null {
        const registeredRenderTrees = this.renderTrees.values();
        const renderTrees = Array.from(registeredRenderTrees);
        const renderTree =
            renderTrees.find(
                (registered) =>
                    registered.locateableComponents !== null &&
                    registered.locateableComponents.locationOfRenderedComponent(
                        componentId,
                    ) !== null,
            ) ?? null;

        return renderTree;
    }

    static zoomOnCell(componentId: string): void {
        const zoomController = ComponentZoomController.getInstance();

        zoomController.panelActionExecutor.execute(
            () => {
                const renderTree = zoomController.findRenderTree(componentId);
                if (renderTree === null) {
                    return null;
                }
                const { locateableComponents, scrollable } = renderTree;
                if (locateableComponents === null || scrollable === null) {
                    return null;
                }
                const cellLocation =
                    locateableComponents.locationOfRenderedComponent(
                        componentId,
                    );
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

    static zoomOnText(componentId: string, from: number, to: number): void {
        const zoomController = ComponentZoomController.getInstance();

        zoomController.panelActionExecutor.execute(
            () => {
                const renderTree = zoomController.findRenderTree(componentId);
                if (renderTree === null) {
                    return null;
                }
                const { locateableComponents, locateableText, scrollable } =
                    renderTree;
                if (locateableComponents === null || scrollable === null) {
                    return null;
                }
                const textLocation =
                    locateableText === null
                        ? null
                        : locateableText.locationOfRenderedText(
                              componentId,
                              from,
                              to,
                          );
                const location =
                    textLocation ??
                    locateableComponents.locationOfRenderedComponent(
                        componentId,
                    );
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
