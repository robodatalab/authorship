import * as Vitest from "vitest";
import { vi } from "vitest";

import * as ServerConnection from "../../../extension/async_jobs/server_connection";

Vitest.describe("ServerConnection", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("reads a route from the port it is given", async () => {
        const fetch = vi.fn(async () => Response.json({ pages: 3 }));
        vi.stubGlobal("fetch", fetch);
        const server = new ServerConnection.ServerConnection(() => 4321);

        const answer = await server.fetch("/pages");

        Vitest.expect(answer).toEqual({ pages: 3 });
        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:4321/pages",
            Vitest.expect.objectContaining({ method: "GET" }),
        );
    });

    Vitest.it("posts a request that has a body", async () => {
        const fetch = vi.fn(async () => Response.json({ id: "job-1" }));
        vi.stubGlobal("fetch", fetch);
        const server = new ServerConnection.ServerConnection(() => 4321);

        await server.fetch("/count", { path: "/notes" });

        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:4321/count",
            Vitest.expect.objectContaining({
                method: "POST",
                body: '{"path":"/notes"}',
            }),
        );
    });

    Vitest.it("fails with the reason the server refused for", async () => {
        vi.stubGlobal("fetch", async () =>
            Response.json({ detail: "No such notes." }, { status: 404 }),
        );
        const server = new ServerConnection.ServerConnection(() => 4321);

        const answer = server.fetch("/pages");

        await Vitest.expect(answer).rejects.toThrow("No such notes.");
    });

    Vitest.it("is answering once the server gives its health", async () => {
        vi.stubGlobal("fetch", async () => Response.json({ ok: true }));
        const server = new ServerConnection.ServerConnection(() => 4321);

        const isAnswering = await server.isAnswering();

        Vitest.expect(isAnswering).toBe(true);
    });

    Vitest.it("is not answering while nothing listens", async () => {
        vi.stubGlobal("fetch", async () => {
            throw new Error("connection refused");
        });
        const server = new ServerConnection.ServerConnection(() => 4321);

        const isAnswering = await server.isAnswering();

        Vitest.expect(isAnswering).toBe(false);
    });
});
