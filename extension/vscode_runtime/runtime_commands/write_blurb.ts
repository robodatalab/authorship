import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as Jobs from "../async_jobs/jobs";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";

interface WrittenSection extends Jobs.ServerJob {
    text: string;
}

@CommandSerialization.registerCommand
export class WriteBlurbCommand implements VscodeCommandExecutor.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const cell = session.document.cellWithId(this.cellId);
        if (!cell) {
            return;
        }

        try {
            const jobId = await Jobs.startServerJob("/generate/blurb", {
                path: session.document.path,
                text: session.document.text,
            });
            const blurb = await Jobs.awaitServerJob<WrittenSection>(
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
