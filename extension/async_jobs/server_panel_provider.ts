import * as vscode from "vscode";

import type * as AsyncJobs from "./async_jobs";
import * as ServerConnection from "./server_connection";

const MILLISECONDS_BETWEEN_STATUS_POLLS = 1500;

const MILLISECONDS_BEFORE_A_STATUS_REQUEST_TIMES_OUT = 10_000;

export class ServerPanelProvider implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private statusPollTimer?: ReturnType<typeof setInterval>;
    private readonly whenEachJobFirstAppeared = new Map<string, number>();

    constructor(
        private readonly server: ServerConnection.ServerConnection,
        private readonly jobs: AsyncJobs.AsyncJobs,
        private readonly resourceFolders: vscode.Uri[],
        private readonly renderPage: (webview: vscode.Webview) => string,
    ) {}

    resolveWebviewView(view: vscode.WebviewView): void {
        this.view = view;
        view.webview.options = {
            enableScripts: true,
            localResourceRoots: this.resourceFolders,
        };
        view.webview.html = this.renderPage(view.webview);

        view.webview.onDidReceiveMessage((message) => {
            if (message?.type === "ready") {
                void this.pollTheServer();
            } else if (message?.type === "stopJob") {
                void this.stopJob(message.path as string, message.id as string);
            }
        });

        void this.pollTheServer();
        this.statusPollTimer = setInterval(
            () => void this.pollTheServer(),
            MILLISECONDS_BETWEEN_STATUS_POLLS,
        );

        view.onDidDispose(() => {
            if (this.statusPollTimer !== undefined) {
                clearInterval(this.statusPollTimer);
                this.statusPollTimer = undefined;
            }
            this.view = undefined;
        });
    }

    private async pollTheServer(): Promise<void> {
        await Promise.all([this.showServingModels(), this.showRunningJobs()]);
    }

    private async showServingModels(): Promise<void> {
        if (!this.view) {
            return;
        }
        try {
            const answered = await this.server.fetch<{ models: unknown }>(
                "/models",
                undefined,
                MILLISECONDS_BEFORE_A_STATUS_REQUEST_TIMES_OUT,
            );
            void this.view.webview.postMessage({
                type: "models",
                models: answered.models,
            });
        } catch (unanswered) {
            if (!ServerConnection.theServerTookTooLongToAnswer(unanswered)) {
                void this.view.webview.postMessage({
                    type: "models",
                    models: null,
                });
            }
        }
    }

    private secondsSinceTheJobFirstAppeared(documentPath: string): number {
        const firstAppearedAt =
            this.whenEachJobFirstAppeared.get(documentPath) ?? Date.now();
        this.whenEachJobFirstAppeared.set(documentPath, firstAppearedAt);
        return Math.round((Date.now() - firstAppearedAt) / 1000);
    }

    private forgetJobsThatAreOver(documentPathsStillQueued: string[]): void {
        for (const documentPath of this.whenEachJobFirstAppeared.keys()) {
            if (!documentPathsStillQueued.includes(documentPath)) {
                this.whenEachJobFirstAppeared.delete(documentPath);
            }
        }
    }

    private async showRunningJobs(): Promise<void> {
        if (!this.view) {
            return;
        }
        try {
            const answered = await this.server.fetch<{
                jobs: {
                    id: string;
                    kind: string;
                    path: string;
                    status: string;
                }[];
            }>(
                "/jobs",
                undefined,
                MILLISECONDS_BEFORE_A_STATUS_REQUEST_TIMES_OUT,
            );
            const jobs = answered.jobs.map((job) => ({
                id: job.id,
                kind: job.kind,
                path: job.path,
                name: vscode.workspace.asRelativePath(
                    vscode.Uri.file(job.path),
                ),
                status: job.status,
                secondsRunning: this.secondsSinceTheJobFirstAppeared(job.path),
            }));
            this.forgetJobsThatAreOver(answered.jobs.map((job) => job.path));
            void this.view.webview.postMessage({ type: "jobs", jobs });
        } catch (unanswered) {
            if (!ServerConnection.theServerTookTooLongToAnswer(unanswered)) {
                void this.view.webview.postMessage({
                    type: "jobs",
                    jobs: null,
                });
            }
        }
    }

    private async stopJob(documentPath: string, jobId: string): Promise<void> {
        try {
            await this.jobs.cancelJob(documentPath, jobId);
        } catch {}
        await this.showRunningJobs();
    }
}
