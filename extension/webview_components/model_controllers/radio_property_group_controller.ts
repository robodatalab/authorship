import * as PanelActionExecutor from "../view_controllers/panel_action_executor";

export interface Activatable {
    activate(): void;
    deactivate(): void;
}

export class RadioPropertyGroupController {
    private static instance: RadioPropertyGroupController | null = null;
    private groups: Map<string, Map<string, Activatable>> = new Map<
        string,
        Map<string, Activatable>
    >();

    private constructor(
        private readonly panelActionExecutor: PanelActionExecutor.PanelActionExecutor,
    ) {}

    private static getInstance(): RadioPropertyGroupController {
        if (RadioPropertyGroupController.instance === null) {
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            RadioPropertyGroupController.instance =
                new RadioPropertyGroupController(panelActionExecutor);
        }
        return RadioPropertyGroupController.instance;
    }

    private tryAddGroup(groupId: string): Map<string, Activatable> {
        let group = this.groups.get(groupId) ?? null;
        if (group === null) {
            group = new Map<string, Activatable>();
            this.groups.set(groupId, group);
        }

        return group;
    }

    static registerActivatable(
        groupId: string,
        componentId: string,
        i: Activatable,
    ): void {
        const radioPropertyGroupController =
            RadioPropertyGroupController.getInstance();
        const group = radioPropertyGroupController.tryAddGroup(groupId);
        group.set(componentId, i);
    }

    static unregisterActivatable(groupId: string, componentId: string): void {
        const radioPropertyGroupController =
            RadioPropertyGroupController.getInstance();
        const group = radioPropertyGroupController.tryAddGroup(groupId);
        group.delete(componentId);
    }

    static activate(groupId: string, componentId: string): void {
        const radioPropertyGroupController =
            RadioPropertyGroupController.getInstance();
        const group = radioPropertyGroupController.tryAddGroup(groupId);

        radioPropertyGroupController.panelActionExecutor.execute(
            () => {
                const activated = group.get(componentId) ?? null;
                return activated;
            },
            (activated) => {
                const registered = group.values();
                const members = Array.from(registered);
                const deactivated = members.filter(
                    (member) => member !== activated,
                );
                for (const member of deactivated) {
                    member.deactivate();
                }
                activated.activate();
            },
        );
    }
}
