import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as Parser from "authordoc/storydoc/parser";
import type * as AuthorFileSession from "../author_file_session";
import * as AuthorFileSessionManager from "../author_file_session_manager";
import * as Jobs from "../async_jobs/jobs";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";

const STAGES = ["concepts", "plots", "mesh", "scenes", "choices", "validity"];

interface StoryGenerationJob extends Jobs.ServerJob {
    story: string | null;
}

interface WorkflowStateController {
    getProgressCell(
        document: Storydoc.Document,
    ): StoryGenerationProgressCell.StoryGenerationProgressCell;
    setState(
        state: WorkflowState | null,
        session: AuthorFileSession.AuthorFileSession,
    ): void;
    stop(session: AuthorFileSession.AuthorFileSession): void;
}

export class StoryGenerationWorkflow
    implements AuthorFileSession.ContentManager, WorkflowStateController
{
    private workflowManager: vscode.Disposable | null = null;
    private cancellationListener: vscode.Disposable | null = null;

    private currentState: WorkflowState | null = null;

    constructor(readonly progressCellId: string) {}

    getProgressCell(
        document: Storydoc.Document,
    ): StoryGenerationProgressCell.StoryGenerationProgressCell {
        return document.cellWithId(
            this.progressCellId,
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
    }

    onAttached(session: AuthorFileSession.AuthorFileSession): void {
        const cancellationListener = new WorkflowCancellationListener(this);
        this.cancellationListener =
            session.subscribeToDiffs(cancellationListener);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {
        this.cancellationListener?.dispose();
        this.cancellationListener = null;
    }

    start(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager = session.registerManager(this);

        const progressCell = this.getProgressCell(session.document);
        const currentStageId = progressCell.activeStageId(STAGES);
        if (currentStageId === null) {
            this.stop(session);
            return;
        }
        const runJob = new StateRunJob(currentStageId);
        this.setState(runJob, session);
    }

    stop(session: AuthorFileSession.AuthorFileSession): void {
        this.workflowManager?.dispose();
        this.workflowManager = null;
        this.setState(null, session);
        const progressCell = this.getProgressCell(session.document);
        if (progressCell === undefined) {
            return;
        }
        session.modifyDocument((document) => {
            const progressCell = this.getProgressCell(document);
            progressCell.isFinished = true;
            return document;
        });
    }

    setState(
        state: WorkflowState | null,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.currentState?.stop(this, session);
        this.currentState = state;
        if (state === null) {
            return;
        }
        const stateStart: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const progressCell = this.getProgressCell(document);
                    progressCell.setStageState(state.stageId, state.stageState);
                    return document;
                });
                state.start(this, sessionToUpdate);
            },
        };
        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        void commandQueue?.send(stateStart);
    }
}

interface WorkflowState {
    readonly stageId: string;
    readonly stageState: StoryGenerationProgressCell.StoryGenerationStageState;
    start(
        controller: WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void;
    stop(
        controller: WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void;
}

class StateRunJob implements WorkflowState {
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.NotDone;
    private jobId: Promise<string> | null = null;
    private isStopped = false;

    constructor(readonly stageId: string) {}

    start(
        controller: WorkflowStateController,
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
        controller: WorkflowStateController,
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
        controller: WorkflowStateController,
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
        controller.setState(
            new StateMonitorJobResultsReview(
                this.stageId,
                Diff.AuthorDocDiff.diff(
                    documentSentToTheJob,
                    documentReturnedByTheJob,
                ),
            ),
            session,
        );
    }

    private onJobFailed(
        controller: WorkflowStateController,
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

class StateMonitorJobResultsReview
    implements WorkflowState, AuthorFileSession.DiffListener
{
    readonly stageState =
        StoryGenerationProgressCell.StoryGenerationStageState.AwaitingReview;
    private stateController: WorkflowStateController | null = null;
    private subscription: vscode.Disposable | null = null;

    constructor(
        readonly stageId: string,
        private readonly jobResults: Diff.AuthorDocDiff,
    ) {}

    start(
        controller: WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.stateController = controller;
        this.subscription = session.subscribeToDiffs(this);
        const jobResults = this.jobResults;
        const suggestedCellIds = listProposedCellIds(jobResults);
        session.modifyDocument((document) => {
            let documentWithSuggestions = document.clone();
            for (const diff of jobResults.changes) {
                const suggestion = diffAsSuggestion(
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
            progressCell.managedCells = suggestedCellIds;
            return documentWithSuggestions;
        });
    }

    stop(
        controller: WorkflowStateController,
        session: AuthorFileSession.AuthorFileSession,
    ): void {
        this.subscription?.dispose();
        this.subscription = null;
    }

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const controller = this.stateController;
        if (controller === null) {
            return;
        }
        const updatedDocument = baselineDiff.apply(baseline);
        const progressCell = controller.getProgressCell(updatedDocument);
        const remainingManagedCells = progressCell.managedCells.filter(
            (cellId) =>
                updatedDocument.cellWithId(cellId)?.hasSuggestion() === true,
        );

        const managedCellsUpdate: VscodeCommandExecutor.RuntimeCommand = {
            invoke: (sessionToUpdate) => {
                sessionToUpdate.modifyDocument((document) => {
                    const progressCellToUpdate =
                        controller.getProgressCell(document);
                    progressCellToUpdate.managedCells = remainingManagedCells;
                    return document;
                });
            },
        };
        const commandQueue =
            AuthorFileSessionManager.AuthorFileSessionManager.getCommandQueue(
                session,
            );
        void commandQueue?.send(managedCellsUpdate);

        const reviewedProgressCell = controller.getProgressCell(
            session.document,
        );
        const nextStageId = reviewedProgressCell.activeStageId(STAGES);
        if (nextStageId === null) {
            controller.stop(session);
            return;
        }
        const runJob = new StateRunJob(nextStageId);
        controller.setState(runJob, session);
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}

class WorkflowCancellationListener implements AuthorFileSession.DiffListener {
    constructor(private readonly workflow: StoryGenerationWorkflow) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const progressCellRemovalCheck = new CellRemovalCheck(
            this.workflow.progressCellId,
        );
        const isProgressCellRemoved = baselineDiff.changes.some((change) =>
            change.accept(progressCellRemovalCheck),
        );
        if (isProgressCellRemoved) {
            this.workflow.stop(session);
        }
    }

    onDetached(session: AuthorFileSession.AuthorFileSession): void {}
}

class CellRemovalCheck implements Diff.AuthorDocChangeVisitor<boolean> {
    constructor(private readonly cellId: string) {}

    visitCellAdded(_cellAdded: Diff.CellAdded): boolean {
        return false;
    }

    visitCellRemoved(cellRemoved: Diff.CellRemoved): boolean {
        const isTheCell = cellRemoved.cell.uniqueId === this.cellId;
        return isTheCell;
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): boolean {
        return false;
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): boolean {
        return false;
    }

    visitCellTextChanged(_cellTextChanged: Diff.CellTextChanged): boolean {
        return false;
    }
}

class ProposedCellIds implements Diff.AuthorDocChangeVisitor<string[]> {
    visitCellAdded(cellAdded: Diff.CellAdded): string[] {
        return [cellAdded.cell.uniqueId];
    }

    visitCellRemoved(_cellRemoved: Diff.CellRemoved): string[] {
        return [];
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): string[] {
        return [];
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): string[] {
        return [];
    }

    visitCellTextChanged(cellTextChanged: Diff.CellTextChanged): string[] {
        return [cellTextChanged.cellId];
    }
}

class DiffRewrittenAsSuggestion implements Diff.AuthorDocChangeVisitor<Diff.AuthorDocDiff> {
    constructor(private readonly documentToSuggestIn: Storydoc.Document) {}

    visitCellAdded(cellAdded: Diff.CellAdded): Diff.AuthorDocDiff {
        const addedCellText = cellAdded.cell.serialize();
        const addedSource = Parser.deserializeSource(addedCellText);
        const sourceRemoved = Diff.CellTextChanged.fromTexts(
            cellAdded.cell.uniqueId,
            addedSource,
            "",
        );
        const addedCellDocument = Storydoc.Document.fromCells([cellAdded.cell]);
        const emptyCellDocument = sourceRemoved.apply(addedCellDocument);
        const emptyCell = emptyCellDocument.cells[0];
        emptyCell.startSuggestion();
        const emptyCellAdded = new Diff.CellAdded(
            cellAdded.cellIndex,
            emptyCell,
        );
        const sourceWritten = sourceRemoved.invert();
        const suggestion = new Diff.AuthorDocDiff([
            emptyCellAdded,
            sourceWritten,
        ]);
        return suggestion;
    }

    visitCellRemoved(_cellRemoved: Diff.CellRemoved): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellsMoved(_cellsMoved: Diff.CellsMoved): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellHeaderChanged(
        _cellHeaderChanged: Diff.CellHeaderChanged,
    ): Diff.AuthorDocDiff {
        return new Diff.AuthorDocDiff([]);
    }

    visitCellTextChanged(
        cellTextChanged: Diff.CellTextChanged,
    ): Diff.AuthorDocDiff {
        const cellBefore = this.documentToSuggestIn.cellWithId(
            cellTextChanged.cellId,
        );
        if (cellBefore === undefined) {
            return new Diff.AuthorDocDiff([]);
        }
        const cellWithTheSuggestion = cellBefore.clone();
        cellWithTheSuggestion.startSuggestion();
        const suggestionStarted = new Diff.CellHeaderChanged(
            cellBefore,
            cellWithTheSuggestion,
        );
        const suggestion = new Diff.AuthorDocDiff([
            suggestionStarted,
            cellTextChanged,
        ]);
        return suggestion;
    }
}

function diffAsSuggestion(
    diff: Diff.AuthorDocChange,
    documentToSuggestIn: Storydoc.Document,
): Diff.AuthorDocDiff {
    const diffRewrittenAsSuggestion = new DiffRewrittenAsSuggestion(
        documentToSuggestIn,
    );
    const suggestion = diff.accept(diffRewrittenAsSuggestion);
    return suggestion;
}

function listProposedCellIds(proposedChanges: Diff.AuthorDocDiff): string[] {
    const proposedCellIds = new ProposedCellIds();
    const cellIdOfEveryChange = proposedChanges.changes.flatMap((change) => {
        const cellIdsOfTheChange = change.accept(proposedCellIds);
        return cellIdsOfTheChange;
    });
    const uniqueCellIds = new Set(cellIdOfEveryChange);
    return [...uniqueCellIds];
}

export function getActiveProgressCell(
    document: Storydoc.Document,
): StoryGenerationProgressCell.StoryGenerationProgressCell | null {
    const progressCells = document.cells.filter(
        (
            cell,
        ): cell is StoryGenerationProgressCell.StoryGenerationProgressCell =>
            cell instanceof
            StoryGenerationProgressCell.StoryGenerationProgressCell,
    );
    const progressCell = progressCells.find((cell) => !cell.isFinished) ?? null;
    return progressCell;
}
