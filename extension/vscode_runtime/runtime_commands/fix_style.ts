import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Jobs from "../async_jobs/jobs";
import * as MarkdownCell from "authordoc/cells/markdown_cell";

const STYLE_FIX_STATUS = "/fix/style/status";

interface CorrectedSection {
    cellId: string;
    source: string;
}

interface SectionLeftAlone {
    opening: string;
    why: string;
}

interface StyleFixJob extends Jobs.ServerJob {
    leftAlone: SectionLeftAlone[];
    sections: CorrectedSection[];
}

function putCorrectedSectionsIn(
    session: AuthorFileEditorSession.AuthorFileEditorSession,
    corrected: CorrectedSection[],
): void {
    let anySectionChanged = false;
    session.changeTheDocument((story) => {
        const cells = [...story.cells];
        for (const { cellId, source } of corrected) {
            const cellIndex = cells.findIndex(
                (cell) => cell.uniqueId === cellId,
            );
            if (cellIndex === -1) {
                continue;
            }
            const cell = cells[cellIndex];
            if (cell.kind === MarkdownCell.MARKDOWN && cell.source !== source) {
                cells[cellIndex] = cell.withSource(source);
                anySectionChanged = true;
            }
        }
        const storyCorrected = story.withCells(cells);
        return storyCorrected;
    });
    if (anySectionChanged) {
        session.sendDocument();
    }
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

export const FIX_STYLE = "fixStyle";

export class FixStyleCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): FixStyleCommand {
        const command = new FixStyleCommand();
        return command;
    }

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        try {
            const jobId = await Jobs.startServerJob("/fix/style", {
                path: session.document.path,
                text: session.document.text,
            });
            const pass = await Jobs.awaitServerJob<StyleFixJob>(
                STYLE_FIX_STATUS,
                jobId,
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
