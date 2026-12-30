import type * as vscode from "vscode";

import type * as JobProgressTracker from "../../async_jobs/job_progress_tracker";
import * as DeleteJobProgress from "./delete_job_progress";
import * as SetJobProgress from "./set_job_progress";
import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";

export class AsyncJobProgressTracker
    implements JobProgressTracker.JobProgressTracker
{
    private static instance: AsyncJobProgressTracker | null = null;
    private panel: vscode.WebviewPanel | null = null;

    static getInstance(): AsyncJobProgressTracker {
        AsyncJobProgressTracker.instance ??= new AsyncJobProgressTracker();
        return AsyncJobProgressTracker.instance;
    }

    setPanel(panel: vscode.WebviewPanel) {
        this.panel = panel;
    }

    updateJob(
        jobId: string,
        jobProgress: JobProgressTracker.JobProgress,
    ): void {
        const command = new SetJobProgress.SetJobProgressWebviewCommand(
            jobId,
            jobProgress,
        );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel?.webview.postMessage(message);
    }

    removeJob(jobId: string): void {
        const command = new DeleteJobProgress.DeleteJobProgressWebviewCommand(
            jobId,
        );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel?.webview.postMessage(message);
    }
}
