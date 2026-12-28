import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import type * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ModelServer from "../settings/model_server";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";

interface WrittenSection extends AsyncJobs.ServerJob {
    text: string;
}

@CommandSerialization.registerCommand
export class WriteStorySoFarCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const cell = session.document.cellWithId(this.cellId);
        if (!(cell instanceof RecapCell.RecapCell)) {
            return;
        }
        const documents = cell.documents
            .split(",")
            .map((named) => named.trim())
            .filter(Boolean);
        if (documents.length === 0) {
            void vscode.window.showErrorMessage(
                "Name the documents to summarise before writing the story so far.",
            );
            return;
        }

        try {
            const jobId = await ModelServer.JOBS.startJob("/generate/recap", {
                path: session.document.path,
                text: session.document.text,
                documents,
            });
            const storySoFar = await ModelServer.JOBS.awaitJob<WrittenSection>(
                "/generate/recap/status",
                jobId,
                this.cellId,
            );
            session?.modifyDocument((story) => {
                const cell = story.cellWithId(this.cellId);
                if (!(cell instanceof RecapCell.RecapCell)) {
                    return story;
                }
                cell.setRecapText(storySoFar.text);
                return story;
            });
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Cannot write the story so far — is the server running? (${failure instanceof Error ? failure.message : String(failure)})`,
            );
        }
    }
}
