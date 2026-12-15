import * as vscode from "vscode";

import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationProgressCell from "../story_generation/story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../story_generation/story_generation_workflow";
import type * as RuntimeCommand from "./runtime_command";

export const GENERATE_STORY = "generateStory";

export class GenerateStoryCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): GenerateStoryCommand {
        const command = new GenerateStoryCommand();
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const runningWorkflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        if (runningWorkflow !== null) {
            void vscode.window.showInformationMessage(
                "The story generation is already running. Review its suggestions or quit it before you generate again.",
            );
            return;
        }
        session.modifyDocument((document) => {
            const progressCell =
                new StoryGenerationProgressCell.StoryGenerationProgressCell();
            // StoryGenerationInitializer picks this cell up and starts the workflow.
            document.setCells([...document.cells, progressCell]);
            return document;
        });
    }
}
