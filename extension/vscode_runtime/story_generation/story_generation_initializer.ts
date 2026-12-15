import type * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";
import * as StoryGenerationWorkflow from "./story_generation_workflow";

export class StoryGenerationInitializer
    implements AuthorFileSession.DocumentListener
{
    private readonly workflow =
        new StoryGenerationWorkflow.StoryGenerationWorkflow();
    private workflowRegistration: vscode.Disposable | null = null;
    private initializedWorkflows: string[] = [];

    onAttached(): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        const progressCell = document.getCell(
            StoryGenerationProgressCell.StoryGenerationProgressCell,
            StoryGenerationProgressCell.STORY_GENERATION_PROGRESS,
        ) as
            StoryGenerationProgressCell.StoryGenerationProgressCell | undefined;
        const isInitialized = this.initializedWorkflows.some(
            (workflowId) => workflowId === progressCell?.uniqueId,
        );
        if (isInitialized) {
            // nothing to do - this workflow has already been initialized once
            return;
        }

        this.initializedWorkflows.push(progressCell?.uniqueId);
        this.workflowRegistration?.dispose();
        this.workflowRegistration = null;
        if (progressCell !== undefined) {
            this.workflowRegistration = session.registerManager(this.workflow);
            this.workflow.start(session, progressCell);
        }
    }

    onDetached(): void {
        this.workflowRegistration?.dispose();
    }
}
