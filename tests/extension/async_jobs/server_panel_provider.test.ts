import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AsyncJobs from "../../../extension/async_jobs/async_jobs";
import * as ServerConnection from "../../../extension/async_jobs/server_connection";
import * as ServerPanelProvider from "../../../extension/async_jobs/server_panel_provider";

Vitest.describe("ServerPanelProvider", () => {
    Vitest.beforeEach(() => {
        vi.useFakeTimers();
    });
    Vitest.afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    Vitest.it(
        "shows the app's page and tells it what the server serves and runs",
        async () => {
            vi.stubGlobal("fetch", async (url: string) =>
                url.endsWith("/models")
                    ? Response.json({ models: ["counter"] })
                    : Response.json({
                          jobs: [
                              {
                                  id: "job-1",
                                  kind: "count",
                                  path: "/notes",
                                  status: "running",
                              },
                          ],
                      }),
            );
            const postMessage = vi.fn();
            const webview = {
                options: {},
                html: "",
                postMessage,
                onDidReceiveMessage: () => ({ dispose: () => undefined }),
            };
            const server = new ServerConnection.ServerConnection(() => 4321);
            const provider = new ServerPanelProvider.ServerPanelProvider(
                server,
                new AsyncJobs.AsyncJobs(server, {
                    updateJob: () => undefined,
                    removeJob: () => undefined,
                }),
                [],
                () => "<p>Notebooks</p>",
            );

            provider.resolveWebviewView({
                webview,
                onDidDispose: () => ({ dispose: () => undefined }),
            } as never);
            await vi.advanceTimersByTimeAsync(0);

            Vitest.expect(webview.html).toBe("<p>Notebooks</p>");
            Vitest.expect(postMessage).toHaveBeenCalledWith({
                type: "models",
                models: ["counter"],
            });
            Vitest.expect(postMessage).toHaveBeenCalledWith({
                type: "jobs",
                jobs: [
                    {
                        id: "job-1",
                        kind: "count",
                        path: "/notes",
                        name: "/notes",
                        status: "running",
                        secondsRunning: 0,
                    },
                ],
            });
        },
    );
});
