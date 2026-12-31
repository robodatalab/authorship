import * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import * as FunctionCalls from "../../messaging/function_calls";
import type * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ModelServer from "../settings/model_server";
import type * as StyleController from "../../webview/controllers/style_controller";

const STYLE_FIX_STATUS = "/fix/style/status";

export interface CorrectedSection {
    cellId: string;
    source: string;
}

interface SectionLeftAlone {
    opening: string;
    why: string;
}

interface StyleFixJob extends AsyncJobs.ServerJob {
    leftAlone: SectionLeftAlone[];
    sections: CorrectedSection[];
}

async function sendCorrections(
    styleFixName: string,
    sofar: StyleFixJob,
): Promise<void> {
    const styleFix =
        await FunctionCalls.ref<StyleController.StyleFix>(styleFixName);
    await FunctionCalls.call(styleFix.applyCorrections, sofar.sections);
}

function sayWhichSectionsWereLeftAlone(leftAlone: SectionLeftAlone[]): void {
    if (leftAlone.length === 0) {
        return;
    }
    const named = leftAlone
        .map((left) => `“${left.opening}…” — ${left.why}`)
        .join("; ");
    void vscode.window.showWarningMessage(
        leftAlone.length === 1
            ? `One section was left as you wrote it: ${named}`
            : `${leftAlone.length} sections were left as you wrote them: ${named}`,
    );
}

async function runStyleFix(
    documentUri: string,
    story: Storydoc.Document,
    styleFixName: string,
): Promise<void> {
    const document = vscode.Uri.parse(documentUri);
    let sections: CorrectedSection[] = [];
    try {
        const jobId = await ModelServer.JOBS.startJob("/fix/style", {
            path: document.fsPath,
            text: story.text,
        });
        const pass = await ModelServer.JOBS.awaitJob<StyleFixJob>(
            STYLE_FIX_STATUS,
            jobId,
            null,
            sendCorrections.bind(null, styleFixName),
        );
        sections = pass.sections;
        sayWhichSectionsWereLeftAlone(pass.leftAlone);
    } catch (failure) {
        void vscode.window.showErrorMessage(
            `Cannot fix the style — ${failure instanceof Error ? failure.message : String(failure)}`,
        );
    }
    const styleFix =
        await FunctionCalls.ref<StyleController.StyleFix>(styleFixName);
    await FunctionCalls.call(styleFix.finish, sections);
}

export function startStyleFix(
    documentUri: string,
    story: Storydoc.Document,
    styleFixName: string,
): void {
    void runStyleFix(documentUri, story, styleFixName);
}
