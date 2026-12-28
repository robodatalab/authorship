import * as Vitest from "vitest";
import { vi } from "vitest";

import * as PanelActionExecutor from "../../../../extension/webview_components/view_controllers/panel_action_executor";

Vitest.describe("PanelActionExecutor", () => {
    Vitest.it(
        "runs the action on the target after the code that asked for it has finished",
        () => {
            vi.useFakeTimers();
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            const order: string[] = [];

            panelActionExecutor.execute(
                () => "cell",
                (target) => order.push(`action on the ${target}`),
            );
            order.push("asked");
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();

            Vitest.expect(order).toEqual(["asked", "action on the cell"]);
        },
    );

    Vitest.it(
        "waits until the panel has drawn the target, then runs the action once",
        () => {
            vi.useFakeTimers();
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            const drawn: string[] = [];
            const order: string[] = [];

            panelActionExecutor.execute(
                () => drawn[0] ?? null,
                (target) => order.push(`action on the ${target}`),
            );
            vi.advanceTimersByTime(500);
            order.push("drawn");
            drawn.push("cell");
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();

            Vitest.expect(order).toEqual(["drawn", "action on the cell"]);
        },
    );

    Vitest.it(
        "gives up on a target the panel has not drawn after two seconds",
        () => {
            vi.useFakeTimers();
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            const drawn: string[] = [];
            const order: string[] = [];

            panelActionExecutor.execute(
                () => drawn[0] ?? null,
                (target) => order.push(`action on the ${target}`),
            );
            vi.advanceTimersByTime(2000);
            drawn.push("cell");
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();

            Vitest.expect(order).toEqual([]);
        },
    );

    Vitest.it(
        "drops an action that is still waiting when another one is asked for",
        () => {
            vi.useFakeTimers();
            const panelActionExecutor =
                new PanelActionExecutor.PanelActionExecutor();
            const drawn: string[] = [];
            const order: string[] = [];

            panelActionExecutor.execute(
                () => drawn[0] ?? null,
                (target) => order.push(`first action on the ${target}`),
            );
            vi.advanceTimersByTime(500);
            panelActionExecutor.execute(
                () => drawn[0] ?? null,
                (target) => order.push(`second action on the ${target}`),
            );
            drawn.push("cell");
            vi.advanceTimersByTime(5000);
            vi.useRealTimers();

            Vitest.expect(order).toEqual(["second action on the cell"]);
        },
    );
});
