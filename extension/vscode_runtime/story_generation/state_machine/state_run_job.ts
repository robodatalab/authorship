import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../author_file_session";
import * as Jobs from "../../async_jobs/jobs";
import * as StoryGenerationHelpers from "../story_generation_helpers";
import * as StoryGenerationProgressCell from "../story_generation_progress_cell";
import * as StateMonitorJobResultsReview from "./state_monitor_job_results_review";
import * as WorkflowState from "./workflow_state";

interface StoryGenerationJob extends Jobs.ServerJob {
    story: string | null;
}

@WorkflowState.register(
    StoryGenerationProgressCell.StoryGenerationStageState.NotDone,
)
export class StateRunJob implements WorkflowState.WorkflowState {
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.NotDone;
    private jobId: Promise<string> | null = null;
    private isStopped = false;

    constructor(readonly stageId: string) {}

    start(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        const documentSentToTheJob = session.document;
        const path = session.uri.fsPath;
        const story = documentSentToTheJob.serialize();
        const request = { path, story, stage: this.stageId };
        const jobId = Jobs.startServerJob("/generate/story", request);
        this.jobId = jobId;
        const finishedJob = this.awaitJob(jobId);
        finishedJob.then(
            (job) => {
                this.onJobFinished(
                    controller,
                    session,
                    documentSentToTheJob,
                    job,
                );
            },
            (failure: unknown) => {
                this.onJobFailed(controller, session, failure);
            },
        );
    }

    stop(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.isStopped = true;
        const path = session.uri.fsPath;
        const cancellation = this.jobId?.then((jobId) =>
            Jobs.cancelServerJob(path, jobId),
        );
        cancellation?.catch(() => undefined);
    }

    private async awaitJob(
        jobId: Promise<string>,
    ): Promise<StoryGenerationJob> {
        const startedJobId = await jobId;
        const finishedJob = await Jobs.awaitServerJob<StoryGenerationJob>(
            "/generate/story/status",
            startedJobId,
            null,
        );
        return finishedJob;
    }

    private onJobFinished(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
        documentSentToTheJob: Storydoc.Document,
        finishedJob: StoryGenerationJob,
    ): void {
        if (this.isStopped) {
            return;
        }
        if (finishedJob.story === null) {
            controller.stop(session);
            return;
        }
        const documentReturnedByTheJob = Storydoc.Document.deserialize(
            finishedJob.story,
        );
        const jobResults = Diff.AuthorDocDiff.diff(
            documentSentToTheJob,
            documentReturnedByTheJob,
        );
        this.suggestJobResults(controller, session, jobResults);
        const review =
            new StateMonitorJobResultsReview.StateMonitorJobResultsReview(
                this.stageId,
            );
        controller.setState(review, session);
    }

    private suggestJobResults(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
        jobResults: Diff.AuthorDocDiff,
    ): void {
        const suggestedCellIds =
            StoryGenerationHelpers.listProposedCellIds(jobResults);
        const addedCellIds = suggestedCellIds.filter(
            (cellId) => session.document.cellWithId(cellId) === undefined,
        );
        const changedCellIds = suggestedCellIds.filter(
            (cellId) => !addedCellIds.includes(cellId),
        );
        session.modifyDocument((document) => {
            let documentWithSuggestions = document.clone();
            for (const diff of jobResults.changes) {
                const suggestion = StoryGenerationHelpers.diffAsSuggestion(
                    diff,
                    documentWithSuggestions,
                );
                documentWithSuggestions = suggestion.apply(
                    documentWithSuggestions,
                );
            }
            const progressCell = controller.getProgressCell(
                documentWithSuggestions,
            );
            progressCell.addedCells = addedCellIds;
            progressCell.changedCells = changedCellIds;
            return documentWithSuggestions;
        });
    }

    private onJobFailed(
        controller: WorkflowState.WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
        failure: unknown,
    ): void {
        if (this.isStopped) {
            return;
        }
        const reason =
            failure instanceof Error ? failure.message : String(failure);
        void vscode.window.showErrorMessage(
            `Cannot generate the story — is the server running? (${reason})`,
        );
        controller.stop(session);
    }
}
