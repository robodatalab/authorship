import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorshipPanelServingStatus from "../../../extension/webview/panel/AuthorshipPanelServingStatus";

Vitest.describe("AuthorshipPanelServingStatus", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it("says the server is offline when it did not answer", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelServingStatus.AuthorshipPanelServingStatus
                    models={null}
                />,
            );
        });

        Vitest.expect(
            document.querySelector(".alert-danger")!.textContent,
        ).toBe("Model server offline");
    });

    Vitest.it("lists every model with its status", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelServingStatus.AuthorshipPanelServingStatus
                    models={[
                        { model: "plots", status: "running" },
                        { model: "prose", status: "deploying" },
                        { model: "order", status: "stopped" },
                    ]}
                />,
            );
        });

        Vitest.expect(
            [...document.querySelectorAll(".list-group-item .badge")].map(
                (status) => [status.className, status.textContent],
            ),
        ).toEqual([
            ["badge bg-success", "running"],
            ["badge bg-warning", "deploying"],
            ["badge bg-secondary", "stopped"],
        ]);
    });
});
