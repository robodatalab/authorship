import * as vscode from "vscode";

import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationWorkflow from "../story_generation/story_generation_workflow";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

const QUIT_THE_GENERATION = "Quit the Generation";

@CommandSerialization.registerCommand
export class QuitTheStoryGenerationCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const answer = await vscode.window.showWarningMessage(
            "Quit the story generation altogether?",
            {
                modal: true,
                detail: "The story keeps what the stages accepted so far, and a stage waiting for your review is dropped.",
            },
            QUIT_THE_GENERATION,
        );
        if (answer !== QUIT_THE_GENERATION) {
            return;
        }
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        workflow?.stop(session);
    }
}
