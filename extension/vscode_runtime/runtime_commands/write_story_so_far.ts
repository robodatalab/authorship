import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Jobs from "../async_jobs/jobs";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";

interface WrittenSection extends Jobs.ServerJob {
    text: string;
}

export const WRITE_STORY_SO_FAR = "writeStorySoFar";

export class WriteStorySoFarCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): WriteStorySoFarCommand {
        const cellId = serialized.cellId as string;
        const command = new WriteStorySoFarCommand(cellId);
        return command;
    }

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
            const jobId = await Jobs.startServerJob("/generate/recap", {
                path: session.document.path,
                text: session.document.text,
                documents,
            });
            const storySoFar = await Jobs.awaitServerJob<WrittenSection>(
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
