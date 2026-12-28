import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import type * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ModelServer from "../settings/model_server";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";

interface WrittenSection extends AsyncJobs.ServerJob {
    text: string;
}

@CommandSerialization.registerCommand
export class WriteBlurbCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const cell = session.document.cellWithId(this.cellId);
        if (!cell) {
            return;
        }

        try {
            const jobId = await ModelServer.JOBS.startJob("/generate/blurb", {
                path: session.document.path,
                text: session.document.text,
            });
            const blurb = await ModelServer.JOBS.awaitJob<WrittenSection>(
                "/generate/blurb/status",
                jobId,
                this.cellId,
            );
            session?.modifyDocument((story) => {
                const cell = story.cellWithId(this.cellId);
                if (!(cell instanceof BlurbCell.BlurbCell)) {
                    return story;
                }
                cell.setBlurbText(blurb.text);
                return story;
            });
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot write the blurb — is the server running? (${failure instanceof Error ? failure.message : String(failure)})`,
            );
        }
    }
}
