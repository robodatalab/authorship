import type * as JobProgressTracker from "../async_jobs/job_progress_tracker";
import * as RenderedDocument from "./controllers/document/rendered_document";
import type * as TextReference from "../vscode_runtime/webview_commands/text_reference";

export class WebviewRenderState {
    readonly document = new RenderedDocument.RenderedDocument();
    readonly textReferences: Record<string, TextReference.TextReference[]> = {};
    readonly jobProgress: Record<string, JobProgressTracker.JobProgress> = {};
    readonly wordsInEverySection: Record<string, number> = {};
    readonly wordsInTheDocument: number = 0;

    with(changed: Partial<WebviewRenderState>): WebviewRenderState {
        const newState = Object.assign(new WebviewRenderState(), this, changed);
        return newState;
    }
}
