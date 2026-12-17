import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationHelpers from "./story_generation_helpers";
import * as StoryGenerationWorkflow from "./story_generation_workflow";

export class StoryGenerationInitializer
    implements AuthorFileSession.DocumentListener
{
    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        const progressCell =
            StoryGenerationHelpers.getActiveProgressCell(document);
        if (progressCell === null) {
            return;
        }

        const runningWorkflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        if (runningWorkflow !== null) {
            return;
        }

        const workflow = new StoryGenerationWorkflow.StoryGenerationWorkflow(
            progressCell.uniqueId,
        );
        workflow.start(session);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}
