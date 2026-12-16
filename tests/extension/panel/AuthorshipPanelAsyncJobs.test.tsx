import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorshipPanelAsyncJobs from "../../../extension/webview/panel/AuthorshipPanelAsyncJobs";

Vitest.describe("AuthorshipPanelAsyncJobs", () => {
    let root: ReactDomClient.Root;
    let posted: unknown[];

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        posted = [];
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
                <AuthorshipPanelAsyncJobs.AuthorshipPanelAsyncJobs
                    jobs={null}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });

        Vitest.expect(
            document.querySelector(".alert-danger")!.textContent,
        ).toBe("Model server offline");
    });

    Vitest.it("says nothing is queued when there are no jobs", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelAsyncJobs.AuthorshipPanelAsyncJobs
                    jobs={[]}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });

        Vitest.expect(
            document.querySelector(".alert-secondary")!.textContent,
        ).toBe("Nothing queued");
    });

    Vitest.it("lists every job with how long it has run", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelAsyncJobs.AuthorshipPanelAsyncJobs
                    jobs={[
                        {
                            id: "job1",
                            kind: "compile",
                            path: "/stories/one.author",
                            name: "one.author",
                            status: "running",
                            secondsRunning: 65,
                        },
                        {
                            id: "job2",
                            kind: "check",
                            path: "/stories/two.author",
                            name: "two.author",
                            status: "queued",
                            secondsRunning: 0,
                        },
                    ]}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });

        Vitest.expect(
            [...document.querySelectorAll(".list-group-item")].map(
                (job) => job.textContent,
            ),
        ).toEqual(["compileone.author1m 05s", "checktwo.author0s"]);
    });

    Vitest.it("asks for the job to be stopped", async () => {
        await React.act(async () => {
            root.render(
                <AuthorshipPanelAsyncJobs.AuthorshipPanelAsyncJobs
                    jobs={[
                        {
                            id: "job1",
                            kind: "compile",
                            path: "/stories/one.author",
                            name: "one.author",
                            status: "running",
                            secondsRunning: 65,
                        },
                    ]}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });

        await React.act(async () => {
            document
                .querySelector('[title="Stop this compile"]')!
                .dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });

        Vitest.expect(posted).toEqual([
            { type: "stopJob", path: "/stories/one.author", id: "job1" },
        ]);
    });
});
