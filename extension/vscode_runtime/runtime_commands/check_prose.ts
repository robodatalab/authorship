import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as Jobs from "../async_jobs/jobs";
import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import * as HighlightManager from "../highlights/highlight_manager";

interface CheckErrorsJob extends Jobs.ServerJob {
    findings: TextReferencesSynchronizer.TextReference[];
}

export const CHECK_PROSE = "checkProse";

@CommandSerialization.registerCommand
export class CheckProseCommand implements VscodeCommandExecutor.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const highlightManager = session.getManager(
            HighlightManager.HighlightManager,
        );
        try {
            const jobId = await Jobs.startServerJob("/check/errors", {
                path: session.document.path,
                text: session.document.text,
            });
            const checked = await Jobs.awaitServerJob<CheckErrorsJob>(
                "/check/errors/status",
                jobId,
                null,
                (job) =>
                    highlightManager?.setHighlights(CHECK_PROSE, job.findings),
            );
            highlightManager?.setHighlights(CHECK_PROSE, checked.findings);
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot check the prose — is the model server running? (${failure instanceof Error ? failure.message : String(failure)})`,
            );
        }
    }
}
