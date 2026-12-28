import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AsyncJobProgressTracker from "../../../extension/vscode_runtime/webview_commands/async_job_progress_tracker";
import * as ModelServer from "../../../extension/vscode_runtime/settings/model_server";
import * as DeleteJobProgress from "../../../extension/vscode_runtime/webview_commands/delete_job_progress";
import * as SetJobProgress from "../../../extension/vscode_runtime/webview_commands/set_job_progress";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";

Vitest.describe("tracking a server job", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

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
                    postMessage: (message: string) => {
                        const commandSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                        sentToThePage.push(commandSent);
                    },
                },
            };
            AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance().setPanel(
                panel as never,
            );

            await ModelServer.JOBS.awaitJob(
                "/generate/blurb/status",
                "job-1",
                "b1",
            );

            const jobStarted = new SetJobProgress.SetJobProgressWebviewCommand(
                "job-1",
                { references: "b1", progress: 0, messages: [] },
            );
            const jobHalfDone = new SetJobProgress.SetJobProgressWebviewCommand(
                "job-1",
                { references: "b1", progress: 0.5, messages: [] },
            );
            const jobFinished =
                new DeleteJobProgress.DeleteJobProgressWebviewCommand("job-1");
            Vitest.expect(sentToThePage).toStrictEqual([
                jobStarted,
                jobHalfDone,
                jobFinished,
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
                    postMessage: (message: string) => {
                        const commandSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                        sentToThePage.push(commandSent);
                    },
                },
            };
            AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance().setPanel(
                panel as never,
            );

            const failedJob = ModelServer.JOBS.awaitJob(
                "/check/errors/status",
                "job-2",
                null,
            );

            await Vitest.expect(failedJob).rejects.toThrow(
                "The model is not serving.",
            );
            const jobStarted = new SetJobProgress.SetJobProgressWebviewCommand(
                "job-2",
                { references: null, progress: 0, messages: [] },
            );
            const jobFailed = new SetJobProgress.SetJobProgressWebviewCommand(
                "job-2",
                {
                    references: null,
                    progress: 0.25,
                    messages: ["The model is not serving."],
                },
            );
            Vitest.expect(sentToThePage).toStrictEqual([jobStarted, jobFailed]);
        },
    );
});
