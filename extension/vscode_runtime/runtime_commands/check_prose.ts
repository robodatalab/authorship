import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Jobs from "../async_jobs/jobs";

export interface ProseCheckError {
    cellId: string;
    startCharacterOffsetInCell: number;
    endCharacterOffsetInCell: number;
    wordsInTheCell: string;
    isVisible: boolean;
    ruleThatFoundTheError: string;
    isAnErrorOf: "style" | "grammar";
    reasonForError: string;
    correctVersion: string;
}

interface CheckErrorsJob extends Jobs.ServerJob {
    findings: ProseCheckError[];
}

export const CHECK_PROSE = "checkProse";

export class CheckProseCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): CheckProseCommand {
        const command = new CheckProseCommand();
        return command;
    }

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        try {
            const jobId = await Jobs.startServerJob("/check/errors", {
                path: session.document.path,
                text: session.document.text,
            });
            const checked = await Jobs.awaitServerJob<CheckErrorsJob>(
                "/check/errors/status",
                jobId,
                null,
                (job) => session.showProseErrors(job.findings),
            );
            session.showProseErrors(checked.findings);
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot check the prose — is the model server running? (${failure instanceof Error ? failure.message : String(failure)})`,
            );
        }
    }
}
