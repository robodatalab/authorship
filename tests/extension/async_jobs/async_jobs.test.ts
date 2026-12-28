import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AsyncJobs from "../../../extension/async_jobs/async_jobs";
import * as ServerConnection from "../../../extension/async_jobs/server_connection";

Vitest.describe("AsyncJobs", () => {
    Vitest.beforeEach(() => {
        vi.useFakeTimers();
    });
    Vitest.afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    Vitest.it("starts a job and gives its id", async () => {
        const fetch = vi.fn(async () => Response.json({ id: "job-1" }));
        vi.stubGlobal("fetch", fetch);
        const jobs = new AsyncJobs.AsyncJobs(
            new ServerConnection.ServerConnection(() => 4321),
            { updateJob: () => undefined, removeJob: () => undefined },
        );

        const jobId = await jobs.startJob("/count", { path: "/notes" });

        Vitest.expect(jobId).toBe("job-1");
        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:4321/count",
            Vitest.expect.objectContaining({ body: '{"path":"/notes"}' }),
        );
    });

    Vitest.it("cancels a job of a document", async () => {
        const fetch = vi.fn(async () => Response.json({}));
        vi.stubGlobal("fetch", fetch);
        const jobs = new AsyncJobs.AsyncJobs(
            new ServerConnection.ServerConnection(() => 4321),
            { updateJob: () => undefined, removeJob: () => undefined },
        );

        await jobs.cancelJob("/notes", "job-1");

        Vitest.expect(fetch).toHaveBeenCalledWith(
            "http://127.0.0.1:4321/jobs/cancel",
            Vitest.expect.objectContaining({
                body: '{"path":"/notes","id":"job-1"}',
            }),
        );
    });

    Vitest.it(
        "tracks a job until it is done, and gives what it came to",
        async () => {
            vi.stubGlobal(
                "fetch",
                vi
                    .fn()
                    .mockResolvedValueOnce(
                        Response.json({
                            running: true,
                            error: null,
                            progress: 0.5,
                        }),
                    )
                    .mockResolvedValueOnce(
                        Response.json({
                            running: false,
                            error: null,
                            progress: 1,
                            words: 12,
                        }),
                    ),
            );
            const updateJob = vi.fn();
            const removeJob = vi.fn();
            const whileTheJobRuns = vi.fn();
            const jobs = new AsyncJobs.AsyncJobs(
                new ServerConnection.ServerConnection(() => 4321),
                { updateJob, removeJob },
            );

            const jobDone = jobs.awaitJob(
                "/count/status",
                "job-1",
                "page-1",
                whileTheJobRuns,
            );
            await vi.runAllTimersAsync();

            await Vitest.expect(jobDone).resolves.toEqual({
                running: false,
                error: null,
                progress: 1,
                words: 12,
            });
            Vitest.expect(updateJob.mock.calls).toEqual([
                ["job-1", { references: "page-1", progress: 0, messages: [] }],
                [
                    "job-1",
                    { references: "page-1", progress: 0.5, messages: [] },
                ],
            ]);
            Vitest.expect(removeJob.mock.calls).toEqual([["job-1"]]);
            Vitest.expect(whileTheJobRuns.mock.calls).toEqual([
                [{ running: true, error: null, progress: 0.5 }],
            ]);
        },
    );

    Vitest.it("tracks why a job failed", async () => {
        vi.stubGlobal("fetch", async () =>
            Response.json({
                running: false,
                error: "The notes are empty.",
                progress: 0.25,
            }),
        );
        const updateJob = vi.fn();
        const jobs = new AsyncJobs.AsyncJobs(
            new ServerConnection.ServerConnection(() => 4321),
            { updateJob, removeJob: () => undefined },
        );

        const jobFailed = jobs.awaitJob("/count/status", "job-1", null);
        const failure = Vitest.expect(jobFailed).rejects.toThrow(
            "The notes are empty.",
        );
        await vi.runAllTimersAsync();

        await failure;
        Vitest.expect(updateJob).toHaveBeenLastCalledWith("job-1", {
            references: null,
            progress: 0.25,
            messages: ["The notes are empty."],
        });
    });

    Vitest.it("asks again when the server does not answer", async () => {
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockRejectedValueOnce(new Error("connection refused"))
                .mockResolvedValueOnce(
                    Response.json({ running: false, error: null, progress: 1 }),
                ),
        );
        const jobs = new AsyncJobs.AsyncJobs(
            new ServerConnection.ServerConnection(() => 4321),
            { updateJob: () => undefined, removeJob: () => undefined },
        );

        const jobDone = jobs.awaitJob("/count/status", "job-1", null);
        await vi.runAllTimersAsync();

        await Vitest.expect(jobDone).resolves.toEqual({
            running: false,
            error: null,
            progress: 1,
        });
    });
});
