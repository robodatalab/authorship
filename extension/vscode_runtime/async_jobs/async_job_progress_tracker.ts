import type * as vscode from "vscode";

import * as DeleteJobProgress from "../webview_commands/delete_job_progress";
import * as SetJobProgress from "../webview_commands/set_job_progress";
import * as CommandSerialization from "../command_serialization";

export interface JobProgress {
    references: string | null;
    progress: number;
    messages: string[];
}

export class AsyncJobProgressTracker {
    private static instance: AsyncJobProgressTracker | null = null;
    private panel: vscode.WebviewPanel | null = null;

    static getInstance(): AsyncJobProgressTracker {
        AsyncJobProgressTracker.instance ??= new AsyncJobProgressTracker();
        return AsyncJobProgressTracker.instance;
    }

    setPanel(panel: vscode.WebviewPanel) {
        this.panel = panel;
    }

    updateJob(jobId: string, jobProgress: JobProgress): void {
        const command =
            new SetJobProgress.SetJobProgressWebviewCommand(
                jobId,
                jobProgress,
            );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel?.webview.postMessage(message);
    }

    removeJob(jobId: string): void {
        const command =
            new DeleteJobProgress.DeleteJobProgressWebviewCommand(
                jobId
            );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel?.webview.postMessage(message);
    }
}
