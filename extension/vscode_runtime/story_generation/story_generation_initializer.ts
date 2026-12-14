import type * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import * as UnknownCell from "authordoc/storydoc/cells/unknown_cell";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationWorkflow from "./story_generation_workflow";

export class StoryGenerationInitializer
    implements AuthorFileSession.DocumentListener
{
    private progressCellId: string | undefined = undefined;
    private workflowRegistration: vscode.Disposable | null = null;

    onAttached(): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        const progressCell = document.getCell(
            UnknownCell.UnknownCell,
            StoryGenerationWorkflow.PROGRESS_CELL,
        );
        if (progressCell?.uniqueId === this.progressCellId) {
            return;
        }
        this.endWorkflow();
        if (progressCell !== undefined) {
            this.startWorkflow(session, progressCell.uniqueId);
        }
    }

    onDetached(): void {
        this.endWorkflow();
    }

    private startWorkflow(
        session: AuthorFileSession.AuthorFileSession,
        progressCellId: string,
    ): void {
        const workflow = new StoryGenerationWorkflow.StoryGenerationWorkflow(
            progressCellId,
        );
        this.progressCellId = progressCellId;
        this.workflowRegistration = session.registerManager(workflow);
    }

    private endWorkflow(): void {
        this.workflowRegistration?.dispose();
        this.workflowRegistration = null;
        this.progressCellId = undefined;
    }
}
