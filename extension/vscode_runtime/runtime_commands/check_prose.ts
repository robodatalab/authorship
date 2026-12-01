import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Jobs from "../async_jobs/jobs";
import type * as CharacterRangeSynchronizer from "authordoc/synchronizers/character_range_synchronizer";

export interface ProseCheckError
    extends CharacterRangeSynchronizer.SynchronizedRepresentation {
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

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        try {
            const jobId = await Jobs.startServerJob("/check/errors", {
                path: session.document.path,
                text: session.document.text,
            });
            const checked = await Jobs.awaitServerJob<CheckErrorsJob>(
                "/check/errors/status",
                jobId,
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
