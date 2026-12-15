import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";
import * as Parser from "authordoc/storydoc/parser";
import type * as AuthorFileSession from "../author_file_session";
import * as Jobs from "../async_jobs/jobs";
import * as Fetch from "../server/fetch";
import type * as StoryGeneration from "./story_generation";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";

const STAGES = ["concepts", "plots", "mesh", "scenes", "choices", "validity"];

export class StoryGenerationWorkflow
    implements AuthorFileSession.ContentManager
{
    private progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell | null;
    private reviewSubscription: vscode.Disposable | null = null;

    constructor(
        progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    ) {
        this.progressCell = progressCell;
    }

    onAttached(): void {}

    onDetached(): void {
        this.progressCell = null;
        this.reviewSubscription?.dispose();
    }

    start(session: AuthorFileSession.AuthorFileSession): void {
        const step = () => this.step(session);
        const listener = new ReviewListener(step);
        this.reviewSubscription = session.subscribeToDiffs(listener);
    }

    quit(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((document) => {
            const progressCell = getActiveProgressCell(document);
            const generatedCellIds = progressCell?.generatedCellIds ?? [];
            const cells = getCellsInReview(document, generatedCellIds);
            cells.forEach((cell) => cell.rejectSuggestion());
            const emptyCells = cells.filter(isEmpty);
            const progressCells = document.cells.filter(isProgressCell);
            deleteCells(document, [...emptyCells, ...progressCells]);
            return document;
        });
    }

    private step(session: AuthorFileSession.AuthorFileSession): void {
        const progressCell = this.progressCell;
        if (progressCell !== null) {
            void generateStage(session, progressCell, () => this.progressCell);
        }
    }
}

class ReviewListener implements AuthorFileSession.DiffListener {
    constructor(private readonly runNextStage: () => void) {}

    onAttached(session: AuthorFileSession.AuthorFileSession): void {
        const progressCell = getActiveProgressCell(session.document);
        const generatedCellIds = progressCell?.generatedCellIds ?? [];
        const cellsInReview = getCellsInReview(
            session.document,
            generatedCellIds,
        );
        if (cellsInReview.length === 0) {
            this.runNextStage();
        }
    }

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        documentBefore: Storydoc.Document,
    ): void {
        const document = session.document;
        const progressCellBefore = getActiveProgressCell(documentBefore);
        const progressCell = getActiveProgressCell(document);
        if (progressCellBefore === null || progressCell === null) {
            return;
        }
        const cellsBefore = getCellsInReview(
            documentBefore,
            progressCellBefore.generatedCellIds,
        );
        const cellIdsBefore = cellsBefore.map((cell) => cell.uniqueId);
        const cellsToDelete = document.cells.filter(
            (cell) => cellIdsBefore.includes(cell.uniqueId) && isEmpty(cell),
        );
        const cellsInReview = getCellsInReview(
            document,
            progressCell.generatedCellIds,
        );
        const isReviewFinished =
            cellsBefore.length > 0 && cellsInReview.length === 0;
        const reviewedProgressCell = isReviewFinished
            ? finishReview(progressCell)
            : progressCell;
        const isGenerated = STAGES.every(
            (stage) =>
                getStageState(reviewedProgressCell, stage) ===
                StoryGenerationProgressCell.StoryGenerationStageState.Done,
        );
        if (isGenerated) {
            cellsToDelete.push(progressCell);
        }
        queueMicrotask(() => {
            if (cellsToDelete.length > 0 || isReviewFinished) {
                session.modifyDocument((documentReviewed) => {
                    documentReviewed.setCell(reviewedProgressCell);
                    deleteCells(documentReviewed, cellsToDelete);
                    return documentReviewed;
                });
            }
            if (isReviewFinished) {
                this.runNextStage();
            }
        });
    }

    onDetached(): void {}
}

async function generateStage(
    session: AuthorFileSession.AuthorFileSession,
    progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    getCurrentProgressCell: () => StoryGenerationProgressCell.StoryGenerationProgressCell | null,
): Promise<void> {
    const progressCellInDocument = getActiveProgressCell(session.document);
    if (progressCellInDocument === null) {
        return;
    }
    const stage = STAGES.find(
        (stageNotDone) =>
            getStageState(progressCellInDocument, stageNotDone) ===
            StoryGenerationProgressCell.StoryGenerationStageState.NotDone,
    );
    if (stage === undefined) {
        return;
    }
    const path = session.uri.fsPath;
    const sentDocument = session.document;
    const story = sentDocument.serialize();
    const request = { path, story, stage };
    const cancelOnceStopped = () => {
        if (getCurrentProgressCell() === null) {
            const cancellation = Fetch.fetchFromServer("/jobs/cancel", {
                path,
            });
            cancellation.catch(() => undefined);
        }
    };
    try {
        const jobId = await Jobs.startServerJob("/generate/story", request);
        const job =
            await Jobs.awaitServerJob<StoryGeneration.StoryGenerationStageJob>(
                "/generate/story/status",
                jobId,
                null,
                cancelOnceStopped,
            );
        if (getCurrentProgressCell() !== progressCell) {
            return;
        }
        if (job.story === null) {
            deleteProgressCell(session);
            return;
        }
        const generatedDocument = Storydoc.Document.deserialize(job.story);
        const generatedCells = getChangedCells(sentDocument, generatedDocument);
        suggestCells(session, generatedCells, stage);
    } catch (failure) {
        const reason =
            failure instanceof Error ? failure.message : String(failure);
        void vscode.window.showErrorMessage(
            `Cannot generate the story — is the server running? (${reason})`,
        );
    }
}

function deleteProgressCell(
    session: AuthorFileSession.AuthorFileSession,
): void {
    session.modifyDocument((document) => {
        const progressCells = document.cells.filter(isProgressCell);
        deleteCells(document, progressCells);
        return document;
    });
}

function suggestCells(
    session: AuthorFileSession.AuthorFileSession,
    generatedCells: Cell.Cell[],
    stage: string,
): void {
    const progressCell = getActiveProgressCell(session.document);
    if (progressCell === null) {
        return;
    }
    const cellIdsBefore = progressCell.generatedCellIds;
    const cellIdsAdded = generatedCells.map((cell) => cell.uniqueId);
    const generatedCellIds = [...cellIdsBefore, ...cellIdsAdded];
    session.modifyDocument((document) => {
        for (const generatedCell of generatedCells) {
            const cellBefore = document.cellWithId(generatedCell.uniqueId);
            const suggestedCell = createSuggestedCell(
                generatedCell,
                cellBefore,
            );
            if (cellBefore === undefined) {
                document.setCells([...document.cells, suggestedCell]);
            } else {
                document.setCell(suggestedCell);
            }
        }
        const cellsInReview = getCellsInReview(document, generatedCellIds);
        const cellIdsInReview = cellsInReview.map((cell) => cell.uniqueId);
        const stageState =
            cellIdsInReview.length === 0
                ? StoryGenerationProgressCell.StoryGenerationStageState.Done
                : StoryGenerationProgressCell.StoryGenerationStageState
                      .AwaitingReview;
        const changedStageStates = new Map([[stage, stageState]]);
        const newProgressCell = createProgressCell(
            progressCell,
            changedStageStates,
            cellIdsInReview,
        );
        document.setCell(newProgressCell);
        return document;
    });
}

function createSuggestedCell(
    generatedCell: Cell.Cell,
    cellBefore: Cell.Cell | undefined,
): Cell.Cell {
    const { uniqueId } = generatedCell;
    const text = generatedCell.serialize();
    const kind = Parser.deserializeKind(text);
    const source = Parser.deserializeSource(text);
    const textBefore =
        cellBefore?.serialize() ?? serializeEmptyCell(generatedCell);
    const { suggestion = textBefore } =
        Parser.deserializeAttributes(textBefore);
    const attributes = { ...Parser.deserializeAttributes(text), suggestion };
    const suggestedText = Parser.serializeCell(
        kind,
        uniqueId,
        attributes,
        false,
        source,
    );
    const suggestedDocument = Storydoc.Document.deserialize(suggestedText);
    const [suggestedCell] = suggestedDocument.cells;
    return suggestedCell;
}

function getChangedCells(
    documentBefore: Storydoc.Document,
    document: Storydoc.Document,
): Cell.Cell[] {
    const changedCells = document.cells.filter((cell) => {
        const cellBefore = documentBefore.cellWithId(cell.uniqueId);
        return cell.serialize() !== cellBefore?.serialize();
    });
    return changedCells;
}

export function getActiveProgressCell(
    document: Storydoc.Document,
): StoryGenerationProgressCell.StoryGenerationProgressCell | null {
    const progressCells = document.cells.filter(isProgressCell);
    const progressCell = progressCells.find((cell) => !cell.isFinished) ?? null;
    return progressCell;
}

function getStageState(
    progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    stage: string,
): StoryGenerationProgressCell.StoryGenerationStageState {
    const stageWritten = progressCell.stages.find(
        (stageInCell) => stageInCell.name === stage,
    );
    const stageState =
        stageWritten?.state ??
        StoryGenerationProgressCell.StoryGenerationStageState.NotDone;
    return stageState;
}

function createProgressCell(
    progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    changedStageStates: ReadonlyMap<
        string,
        StoryGenerationProgressCell.StoryGenerationStageState
    >,
    generatedCellIds: readonly string[],
): StoryGenerationProgressCell.StoryGenerationProgressCell {
    const stages = STAGES.map((stage) => {
        const stageState =
            changedStageStates.get(stage) ?? getStageState(progressCell, stage);
        const stageWithState =
            new StoryGenerationProgressCell.StoryGenerationStage(
                stage,
                stageState,
            );
        return stageWithState;
    });
    const folded = progressCell.getFolded();
    const newProgressCell =
        new StoryGenerationProgressCell.StoryGenerationProgressCell(
            stages,
            generatedCellIds,
            folded,
            progressCell.isFinished,
            progressCell.uniqueId,
        );
    return newProgressCell;
}

function finishReview(
    progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
): StoryGenerationProgressCell.StoryGenerationProgressCell {
    const stagesInReview = STAGES.filter(
        (stage) =>
            getStageState(progressCell, stage) ===
            StoryGenerationProgressCell.StoryGenerationStageState
                .AwaitingReview,
    );
    const stageStates = stagesInReview.map(
        (stage) =>
            [
                stage,
                StoryGenerationProgressCell.StoryGenerationStageState.Done,
            ] as const,
    );
    const changedStageStates = new Map(stageStates);
    const reviewedProgressCell = createProgressCell(
        progressCell,
        changedStageStates,
        progressCell.generatedCellIds,
    );
    return reviewedProgressCell;
}

function getCellsInReview(
    document: Storydoc.Document,
    generatedCellIds: readonly string[],
): Cell.Cell[] {
    const cellsInReview = document.cells.filter(
        (cell) =>
            generatedCellIds.includes(cell.uniqueId) && cell.hasSuggestion(),
    );
    return cellsInReview;
}

function isProgressCell(
    cell: Cell.Cell,
): cell is StoryGenerationProgressCell.StoryGenerationProgressCell {
    return (
        cell instanceof StoryGenerationProgressCell.StoryGenerationProgressCell
    );
}

function serializeEmptyCell(cell: Cell.Cell): string {
    const text = cell.serialize();
    const kind = Parser.deserializeKind(text);
    const emptyText = Parser.serializeCell(kind, cell.uniqueId, {}, false, "");
    return emptyText;
}

function isEmpty(cell: Cell.Cell): boolean {
    const text = cell.serialize();
    const emptyText = serializeEmptyCell(cell);
    return text === emptyText;
}

function deleteCells(document: Storydoc.Document, cells: Cell.Cell[]): void {
    const cellIds = cells.map((cell) => cell.uniqueId);
    const cellsLeft = document.cells.filter(
        (cell) => !cellIds.includes(cell.uniqueId),
    );
    document.setCells(cellsLeft);
}
