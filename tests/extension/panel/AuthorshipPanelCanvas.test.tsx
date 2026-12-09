import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorshipPanelCanvas from "../../../extension/webview/panel/AuthorshipPanelCanvas";

Vitest.describe("AuthorshipPanelCanvas", () => {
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

    Vitest.it("shows the jobs first", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelCanvas.AuthorshipPanelCanvas
                    jobs={[]}
                    models={[{ model: "plots", status: "running" }]}
                    sendMessagesToVscode={() => undefined}
                />,
            );
        });

        Vitest.expect([
            document.querySelector(".nav-link.active")!.getAttribute("title"),
            document.querySelector(".tab-pane.active")!.textContent,
        ]).toEqual(["Jobs Status", "Nothing queued"]);
    });

    Vitest.it("shows the models once Serving Status is chosen", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelCanvas.AuthorshipPanelCanvas
                    jobs={[]}
                    models={[{ model: "plots", status: "running" }]}
                    sendMessagesToVscode={() => undefined}
                />,
            );
        });

        await React.act(async () => {
            document
                .querySelector('.nav-link[title="Serving Status"]')!
                .dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });

        Vitest.expect([
            document.querySelector(".nav-link.active")!.getAttribute("title"),
            document.querySelector(".tab-pane.active")!.textContent,
        ]).toEqual(["Serving Status", "plotsrunning"]);
    });
});
