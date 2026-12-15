import type * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationWorkflow from "./story_generation_workflow";

export class StoryGenerationInitializer
    implements AuthorFileSession.DocumentListener
{
    private readonly workflows = new Map<
        string,
        StoryGenerationWorkflow.StoryGenerationWorkflow
    >();
    private readonly workflowRegistrations: vscode.Disposable[] = [];

    onAttached(): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        const progressCell =
            StoryGenerationWorkflow.getActiveProgressCell(document);
        if (progressCell === null) {
            return;
        }

        let workflow = this.workflows.get(progressCell.uniqueId) ?? null;
        if (workflow === null) {
            workflow = new StoryGenerationWorkflow.StoryGenerationWorkflow(
                progressCell,
            );
            this.workflows.set(progressCell.uniqueId, workflow);
            const workflowRegistration = session.registerManager(workflow);
            this.workflowRegistrations.push(workflowRegistration);
            workflow.start(session);
        }
    }

    onDetached(): void {
        for (const workflowRegistration of this.workflowRegistrations) {
            workflowRegistration.dispose();
        }
    }
}
