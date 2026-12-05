import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export const GENERATE_STORY = "generateStory";

export class GenerateStoryCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): GenerateStoryCommand {
        const command = new GenerateStoryCommand();
        return command;
    }

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        await session.storyGenerationWorkflow.runTheNextStage();
    }
}
