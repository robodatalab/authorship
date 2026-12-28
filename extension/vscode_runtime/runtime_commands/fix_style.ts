import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import type * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ModelServer from "../settings/model_server";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";

const STYLE_FIX_STATUS = "/fix/style/status";

interface CorrectedSection {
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

function putCorrectedSectionsIn(
    session: AuthorFileSession.AuthorFileSession,
    corrected: CorrectedSection[],
): void {
    session.modifyDocument((story) => {
        for (const { cellId, source } of corrected) {
            const cell = story.cellWithId(cellId);
            if (
                cell instanceof MarkdownCell.MarkdownCell &&
                cell.markdownText !== source
            ) {
                cell.setMarkdownText(source);
            }
        }
        return story;
    });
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

@CommandSerialization.registerCommand
export class FixStyleCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        try {
            const jobId = await ModelServer.JOBS.startJob("/fix/style", {
                path: session.document.path,
                text: session.document.text,
            });
            const pass = await ModelServer.JOBS.awaitJob<StyleFixJob>(
                STYLE_FIX_STATUS,
                jobId,
                null,
                (sofar) => putCorrectedSectionsIn(session, sofar.sections),
            );
            putCorrectedSectionsIn(session, pass.sections);
            sayWhichSectionsWereLeftAlone(pass.leftAlone);
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot fix the style — ${failure instanceof Error ? failure.message : String(failure)}`,
            );
        }
    }
}
