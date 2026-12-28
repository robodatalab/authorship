import * as Vitest from "vitest";

import * as RadioPropertyGroupController from "../../../../extension/webview_components/model_controllers/radio_property_group_controller";

Vitest.describe("RadioPropertyGroupController", () => {
    Vitest.beforeEach(() => {
        Vitest.vi.useFakeTimers();
    });

    Vitest.afterEach(() => {
        Vitest.vi.useRealTimers();
        RadioPropertyGroupController.RadioPropertyGroupController.unregisterActivatable(
            "editors",
            "first",
        );
        RadioPropertyGroupController.RadioPropertyGroupController.unregisterActivatable(
            "editors",
            "second",
        );
        RadioPropertyGroupController.RadioPropertyGroupController.unregisterActivatable(
            "tabs",
            "first",
        );
    });

    Vitest.describe("activate", () => {
        Vitest.it(
            "deactivates the other components of the group, then activates the component",
            () => {
                const calls: string[] = [];
                const first: RadioPropertyGroupController.Activatable = {
                    activate: () => {
                        calls.push("first activated");
                    },
                    deactivate: () => {
                        calls.push("first deactivated");
                    },
                };
                const second: RadioPropertyGroupController.Activatable = {
                    activate: () => {
                        calls.push("second activated");
                    },
                    deactivate: () => {
                        calls.push("second deactivated");
                    },
                };
                RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                    "editors",
                    "first",
                    first,
                );
                RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                    "editors",
                    "second",
                    second,
                );

                RadioPropertyGroupController.RadioPropertyGroupController.activate(
                    "editors",
                    "second",
                );
                Vitest.vi.advanceTimersByTime(5000);

                Vitest.expect(calls).toEqual([
                    "first deactivated",
                    "second activated",
                ]);
            },
        );

        Vitest.it("leaves the components of other groups alone", () => {
            const calls: string[] = [];
            const firstEditor: RadioPropertyGroupController.Activatable = {
                activate: () => {
                    calls.push("first editor activated");
                },
                deactivate: () => {
                    calls.push("first editor deactivated");
                },
            };
            const firstTab: RadioPropertyGroupController.Activatable = {
                activate: () => {
                    calls.push("first tab activated");
                },
                deactivate: () => {
                    calls.push("first tab deactivated");
                },
            };
            RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                "editors",
                "first",
                firstEditor,
            );
            RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                "tabs",
                "first",
                firstTab,
            );

            RadioPropertyGroupController.RadioPropertyGroupController.activate(
                "editors",
                "first",
            );
            Vitest.vi.advanceTimersByTime(5000);

            Vitest.expect(calls).toEqual(["first editor activated"]);
        });

        Vitest.it(
            "activates a component registered after it was asked for",
            () => {
                const calls: string[] = [];
                const first: RadioPropertyGroupController.Activatable = {
                    activate: () => {
                        calls.push("first activated");
                    },
                    deactivate: () => {
                        calls.push("first deactivated");
                    },
                };

                RadioPropertyGroupController.RadioPropertyGroupController.activate(
                    "editors",
                    "first",
                );
                Vitest.vi.advanceTimersByTime(500);
                RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                    "editors",
                    "first",
                    first,
                );
                Vitest.vi.advanceTimersByTime(5000);

                Vitest.expect(calls).toEqual(["first activated"]);
            },
        );

        Vitest.it("does not deactivate an unregistered component", () => {
            const calls: string[] = [];
            const first: RadioPropertyGroupController.Activatable = {
                activate: () => {
                    calls.push("first activated");
                },
                deactivate: () => {
                    calls.push("first deactivated");
                },
            };
            const second: RadioPropertyGroupController.Activatable = {
                activate: () => {
                    calls.push("second activated");
                },
                deactivate: () => {
                    calls.push("second deactivated");
                },
            };
            RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                "editors",
                "first",
                first,
            );
            RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
                "editors",
                "second",
                second,
            );
            RadioPropertyGroupController.RadioPropertyGroupController.unregisterActivatable(
                "editors",
                "first",
            );

            RadioPropertyGroupController.RadioPropertyGroupController.activate(
                "editors",
                "second",
            );
            Vitest.vi.advanceTimersByTime(5000);

            Vitest.expect(calls).toEqual(["second activated"]);
        });
    });
});
