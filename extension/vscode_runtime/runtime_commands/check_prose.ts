import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import type * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ModelServer from "../settings/model_server";
import type * as TextReference from "../webview_commands/text_reference";
import * as TextReferencesManager from "../webview_commands/text_references_manager";

interface CheckErrorsJob extends AsyncJobs.ServerJob {
    findings: TextReference.TextReference[];
}

export const CHECK_PROSE = "checkProse";

@CommandSerialization.registerCommand
export class CheckProseCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const textReferencesManager = session.getManager(
            TextReferencesManager.TextReferencesManager,
        );
        try {
            const jobId = await ModelServer.JOBS.startJob("/check/errors", {
                path: session.document.path,
                text: session.document.text,
            });
            const checked = await ModelServer.JOBS.awaitJob<CheckErrorsJob>(
                "/check/errors/status",
                jobId,
                null,
                (job) =>
                    textReferencesManager?.setTextReferences(
                        CHECK_PROSE,
                        job.findings,
                    ),
            );
            textReferencesManager?.setTextReferences(
                CHECK_PROSE,
                checked.findings,
            );
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot check the prose — is the model server running? (${failure instanceof Error ? failure.message : String(failure)})`,
            );
        }
    }
}
