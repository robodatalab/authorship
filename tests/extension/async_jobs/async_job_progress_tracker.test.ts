import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AsyncJobProgressTracker from "../../../extension/vscode_runtime/async_jobs/async_job_progress_tracker";
import * as Jobs from "../../../extension/vscode_runtime/async_jobs/jobs";

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("tracking a server job", () => {
    Vitest.it(
        "sends the page the progress of the job and the entity it references while it runs, and deletes it once the job finishes",
        async () => {
            const statuses = [
                { running: true, error: null, progress: 0.5 },
                { running: false, error: null, progress: 1 },
            ];
            vi.stubGlobal("fetch", () =>
                Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve(statuses.shift()),
                }),
            );
            const sentToThePage: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        sentToThePage.push(message);
                    },
                },
            };
            AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance().setPanel(
                panel as never,
            );

            await Jobs.awaitServerJob("/generate/blurb/status", "job-1", "b1");

            Vitest.expect(sentToThePage).toEqual([
                {
                    type: "setJobProgress",
                    jobId: "job-1",
                    jobProgress: { references: "b1", progress: 0, messages: [] },
                },
                {
                    type: "setJobProgress",
                    jobId: "job-1",
                    jobProgress: {
                        references: "b1",
                        progress: 0.5,
                        messages: [],
                    },
                },
                { type: "deleteJobProgress", jobId: "job-1" },
            ]);
        },
    );

    Vitest.it(
        "sends the page a failed job with the error the server gave",
        async () => {
            const statuses = [
                {
                    running: false,
                    error: "The model is not serving.",
                    progress: 0.25,
                },
            ];
            vi.stubGlobal("fetch", () =>
                Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve(statuses.shift()),
                }),
            );
            const sentToThePage: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        sentToThePage.push(message);
                    },
                },
            };
            AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance().setPanel(
                panel as never,
            );

            const failedJob = Jobs.awaitServerJob(
                "/check/errors/status",
                "job-2",
                null,
            );

            await Vitest.expect(failedJob).rejects.toThrow(
                "The model is not serving.",
            );
            Vitest.expect(sentToThePage).toEqual([
                {
                    type: "setJobProgress",
                    jobId: "job-2",
                    jobProgress: { references: null, progress: 0, messages: [] },
                },
                {
                    type: "setJobProgress",
                    jobId: "job-2",
                    jobProgress: {
                        references: null,
                        progress: 0.25,
                        messages: ["The model is not serving."],
                    },
                },
            ]);
        },
    );
});
