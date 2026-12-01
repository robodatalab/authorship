import * as vscode from "vscode";

import type * as Cell from "authordoc/cells/cell";
import * as CharacterCell from "authordoc/cells/character_cell";
import * as PlotCell from "authordoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import * as UnknownCell from "authordoc/cells/unknown_cell";
import * as Diff from "authordoc/diff";
import * as Parser from "authordoc/parser";
import * as Storydoc from "authordoc/storydoc";
import * as Suggestion from "authordoc/suggestion";
import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as Fetch from "../server/fetch";
import * as Jobs from "../async_jobs/jobs";
import type * as StoryGeneration from "./story_generation";

const STAGES_IN_ORDER = [
    "concept titles",
    "concepts",
    "cast",
    "plots",
    "mesh",
    "scenes",
    "choices",
    "validity",
];

const SHOWN_BY_THE_STAGE: Readonly<Record<string, StoryGeneration.StoryGenerationShown>> = {
    "concept titles": {
        kind: "command",
        cellKind: SalientConceptCell.SALIENT_CONCEPT,
        commandName: "insertCell",
    },
    concepts: { kind: "cells", cellKind: SalientConceptCell.SALIENT_CONCEPT },
    cast: { kind: "command", cellKind: CharacterCell.CHARACTER, commandName: "insertCell" },
    plots: { kind: "cells", cellKind: PlotCell.PLOT },
    mesh: { kind: "cells", cellKind: PlotCell.PLOT },
    scenes: { kind: "editor" },
    choices: { kind: "editor" },
    validity: { kind: "editor" },
};

const STAGES_DONE_BY_THE_AUTHOR: ReadonlySet<string> = new Set([
    "concept titles",
    "cast",
]);

const CHECKPOINT = "GeneratedDocumentCheckpoint";

const STAGE_IN_THE_CHECKPOINT = "stage: ";

const STAGE_DONE = "True";

const STAGE_AWAITING_REVIEW = "Review";

const STAGE_NOT_DONE = "False";

const PROPOSED_BY_THE_STAGE = "proposed by the stage: ";

function whatTheCastLeavesUndone(document: Storydoc.Document): string | null {
    const characters = document.cells.filter(
        (cell): cell is CharacterCell.CharacterCell => cell instanceof CharacterCell.CharacterCell,
    );
    if (characters.length === 0) {
        return "Add the characters of the story before continuing: the cast has none.";
    }
    const untied = characters.filter(
        (character) => character.concepts(document).length === 0,
    );
    if (untied.length === 0) {
        return null;
    }
    const namesOfTheUntied = untied.map((character) => character.title).join(", ");
    return `Tie every character to the concepts it supports before continuing: ${namesOfTheUntied} supports none.`;
}

const LEFT_UNDONE_BY_THE_STAGE: ReadonlyMap<
    string,
    (document: Storydoc.Document) => string | null
> = new Map([["cast", whatTheCastLeavesUndone]]);

function emptyCellWithTheIdOf(cell: Cell.Cell): Cell.Cell {
    const marker = `<!-- cell: ${cell.kind} id="${cell.uniqueId}" -->\n`;
    const [emptyCell] = Parser.parse(marker);
    return emptyCell;
}

function cellsProposedByTheStage(
    storyBeforeTheStage: Storydoc.Document,
    storyTheStageLeaves: Storydoc.Document,
): Cell.Cell[] {
    const cellsProposed = storyTheStageLeaves.cells.filter(
        (cell) =>
            cell.kind !== CHECKPOINT &&
            storyBeforeTheStage.cellWithId(cell.uniqueId) === undefined,
    );
    return cellsProposed;
}

function withTheCellsProposedEmpty(
    storyBeforeTheStage: Storydoc.Document,
    storyTheStageLeaves: Storydoc.Document,
): Cell.Cell[] {
    const cells = [...storyBeforeTheStage.cells];
    let whereTheNextCellProposedGoes = 0;
    for (const cell of storyTheStageLeaves.cells) {
        if (cell.kind === CHECKPOINT) {
            continue;
        }
        const standing = cells.findIndex(
            (held) => held.uniqueId === cell.uniqueId,
        );
        if (standing !== -1) {
            whereTheNextCellProposedGoes = standing + 1;
            continue;
        }
        const emptyCell = emptyCellWithTheIdOf(cell);
        cells.splice(whereTheNextCellProposedGoes, 0, emptyCell);
        whereTheNextCellProposedGoes += 1;
    }
    return cells;
}

function suggestionOfTheStage(cellBefore: Cell.Cell, cell: Cell.Cell): Suggestion.Suggestion | null {
    const documentBefore = Storydoc.Document.fromCells([cellBefore]);
    const documentAfter = Storydoc.Document.fromCells([cell]);
    const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);
    if (diff.empty()) {
        return null;
    }
    const suggestion = new Suggestion.Suggestion(cell.uniqueId, diff);
    return suggestion;
}

function withTheSuggestionsOfTheStage(
    storyBeforeTheStage: Storydoc.Document,
    storyTheStageLeaves: Storydoc.Document,
): Storydoc.Document {
    const cells = withTheCellsProposedEmpty(
        storyBeforeTheStage,
        storyTheStageLeaves,
    );
    const suggestions = cells.flatMap((cellBefore) => {
        const cell = storyTheStageLeaves.cellWithId(cellBefore.uniqueId);
        if (cell === undefined || cell.kind === CHECKPOINT) {
            return [];
        }
        const suggestion = suggestionOfTheStage(cellBefore, cell);
        return suggestion === null ? [] : [suggestion];
    });
    const documentWithTheSuggestions = Storydoc.Document.fromCells(
        cells,
        storyBeforeTheStage.path,
        suggestions,
    );
    return documentWithTheSuggestions;
}

function idsProposedInTheCheckpoint(document: Storydoc.Document): string[] {
    const checkpoint = document.getCell(UnknownCell.UnknownCell, CHECKPOINT);
    const lines = checkpoint?.source.split("\n") ?? [];
    const line = lines.find((written) =>
        written.startsWith(PROPOSED_BY_THE_STAGE),
    );
    if (line === undefined) {
        return [];
    }
    const idsWritten = line.slice(PROPOSED_BY_THE_STAGE.length);
    const idsProposed = idsWritten.split(", ");
    return idsProposed;
}

function stateOfEachStageInTheCheckpoint(
    document: Storydoc.Document,
): Map<string, string> {
    const checkpoint = document.getCell(UnknownCell.UnknownCell, CHECKPOINT);
    const lines = checkpoint?.source.split("\n") ?? [];
    const stateOfEachStage = new Map<string, string>();
    for (const line of lines) {
        if (!line.startsWith(STAGE_IN_THE_CHECKPOINT)) {
            continue;
        }
        const written = line.slice(STAGE_IN_THE_CHECKPOINT.length);
        const stateAt = written.lastIndexOf(": ");
        const stage = written.slice(0, stateAt);
        const state = written.slice(stateAt + 2);
        stateOfEachStage.set(stage, state);
    }
    return stateOfEachStage;
}

function stagesOf(document: Storydoc.Document): StoryGeneration.StoryGenerationWorkflowStage[] {
    const stateOfEachStage = stateOfEachStageInTheCheckpoint(document);
    const stages = STAGES_IN_ORDER.map((name) => {
        const done = stateOfEachStage.get(name) === STAGE_DONE;
        return { name, done };
    });
    return stages;
}

function stageAwaitingReview(document: Storydoc.Document): string | undefined {
    const stateOfEachStage = stateOfEachStageInTheCheckpoint(document);
    const stageAwaiting = STAGES_IN_ORDER.find(
        (name) => stateOfEachStage.get(name) === STAGE_AWAITING_REVIEW,
    );
    return stageAwaiting;
}

function withTheStageIn(
    document: Storydoc.Document,
    stageChanged: string,
    stateOfTheStage: string,
): Storydoc.Document {
    const lines = stageLinesWithTheStageIn(
        document,
        stageChanged,
        stateOfTheStage,
    );
    const documentWithTheStageChanged = withTheCheckpointWritten(
        document,
        lines,
    );
    return documentWithTheStageChanged;
}

function withTheStageAwaitingReview(
    document: Storydoc.Document,
    stageAwaiting: string,
    cellsProposed: Cell.Cell[],
): Storydoc.Document {
    const stageLines = stageLinesWithTheStageIn(
        document,
        stageAwaiting,
        STAGE_AWAITING_REVIEW,
    );
    const documentWithTheStageAwaitingReview = withTheCheckpointWritten(
        document,
        stageLines,
    );
    const idsProposed = cellsProposed.map((cell) => cell.uniqueId);
    const documentWithTheIdsProposed = withTheIdsProposed(
        documentWithTheStageAwaitingReview,
        idsProposed,
    );
    return documentWithTheIdsProposed;
}

function withTheIdsProposed(document: Storydoc.Document, idsProposed: string[]): Storydoc.Document {
    const checkpoint = document.getCell(UnknownCell.UnknownCell, CHECKPOINT);
    const lines = checkpoint?.source.split("\n") ?? [];
    const otherLines = lines.filter(
        (line) => !line.startsWith(PROPOSED_BY_THE_STAGE),
    );
    const idsProposedWritten = idsProposed.join(", ");
    const linesWithTheIds =
        idsProposed.length === 0
            ? otherLines
            : [...otherLines, `${PROPOSED_BY_THE_STAGE}${idsProposedWritten}`];
    const documentWithTheIds = withTheCheckpointWritten(
        document,
        linesWithTheIds,
    );
    return documentWithTheIds;
}

function stageLinesWithTheStageIn(
    document: Storydoc.Document,
    stageChanged: string,
    stateOfTheStage: string,
): string[] {
    const stateOfEachStage = stateOfEachStageInTheCheckpoint(document);
    const lines = STAGES_IN_ORDER.map((name) => {
        const state =
            name === stageChanged
                ? stateOfTheStage
                : (stateOfEachStage.get(name) ?? STAGE_NOT_DONE);
        return `${STAGE_IN_THE_CHECKPOINT}${name}: ${state}`;
    });
    return lines;
}

function withTheCheckpointWritten(document: Storydoc.Document, lines: string[]): Storydoc.Document {
    const source = lines.join("\n");
    const held = document.getCell(UnknownCell.UnknownCell, CHECKPOINT);
    const checkpoint =
        held === undefined
            ? new UnknownCell.UnknownCell(CHECKPOINT, {}, source)
            : held.withSource(source);
    const others = document.cells.filter(
        (cell) => cell.uniqueId !== checkpoint.uniqueId,
    );
    const documentWithTheCheckpoint = document.withCells([
        ...others,
        checkpoint,
    ]);
    return documentWithTheCheckpoint;
}

function withoutTheCheckpoint(document: Storydoc.Document): Storydoc.Document {
    const checkpoint = document.getCell(UnknownCell.UnknownCell, CHECKPOINT);
    const others = document.cells.filter(
        (cell) => cell.uniqueId !== checkpoint?.uniqueId,
    );
    const documentWithoutTheCheckpoint = document.withCells(others);
    return documentWithoutTheCheckpoint;
}

export function storyGenerationOf(
    document: Storydoc.Document,
    progressOfTheStageRunning: StoryGeneration.StoryGenerationStageJob["progress"] | null,
): StoryGeneration.StoryGeneration | null {
    const stages = stagesOf(document);
    if (progressOfTheStageRunning !== null) {
        return {
            running: true,
            progress: progressOfTheStageRunning,
            stages,
            asked: null,
        };
    }
    const stageAwaiting = stageAwaitingReview(document);
    if (stageAwaiting !== undefined) {
        const shown = SHOWN_BY_THE_STAGE[stageAwaiting];
        return {
            running: false,
            progress: { steps: [] },
            stages,
            asked: { stage: stageAwaiting, shown },
        };
    }
    const stagesDone = stages.filter((stage) => stage.done);
    const someStagesDoneAndSomeNot =
        stagesDone.length > 0 && stagesDone.length < stages.length;
    if (!someStagesDoneAndSomeNot) {
        return null;
    }
    return {
        running: false,
        progress: { steps: [] },
        stages,
        asked: null,
    };
}

function showTheFailureToGenerate(failure: unknown): void {
    void vscode.window.showErrorMessage(
        `Cannot generate the story — is the server running? (${failure instanceof Error ? failure.message : String(failure)})`,
    );
}

export class StoryGenerationWorkflow {
    constructor(private readonly session: AuthorFileEditorSession.AuthorFileEditorSession) {}

    async runTheNextStage(): Promise<void> {
        const stages = stagesOf(this.session.document);
        const nextStage = stages.find((stage) => !stage.done);
        const stageAwaiting = stageAwaitingReview(this.session.document);
        if (nextStage === undefined || stageAwaiting !== undefined) {
            return;
        }
        if (STAGES_DONE_BY_THE_AUTHOR.has(nextStage.name)) {
            this.session.changeTheDocument((document) => {
                const documentAwaitingTheAuthor = withTheStageAwaitingReview(
                    document,
                    nextStage.name,
                    [],
                );
                return documentAwaitingTheAuthor;
            });
            await this.session.writeTheDocumentToItsFile();
            return;
        }
        try {
            await Jobs.startServerJob("/generate/story", {
                path: this.session.document.path,
                story: this.session.document.text,
                stage: nextStage.name,
            });
        } catch (failure) {
            showTheFailureToGenerate(failure);
            return;
        }
        await this.showWhereItStands();
    }

    async accept(): Promise<void> {
        const stageAwaiting = stageAwaitingReview(this.session.document);
        const suggestionsLeft = this.session.document.suggestions;
        if (stageAwaiting === undefined || suggestionsLeft.length > 0) {
            return;
        }
        const whatTheStageLeavesUndone =
            LEFT_UNDONE_BY_THE_STAGE.get(stageAwaiting);
        const leftUndone =
            whatTheStageLeavesUndone === undefined
                ? null
                : whatTheStageLeavesUndone(this.session.document);
        if (leftUndone !== null) {
            void vscode.window.showErrorMessage(leftUndone);
            return;
        }
        this.session.changeTheDocument((document) => {
            const documentWithTheStageDone = withTheStageIn(
                document,
                stageAwaiting,
                STAGE_DONE,
            );
            return documentWithTheStageDone;
        });
        await this.session.writeTheDocumentToItsFile();
        await this.runTheNextStage();
    }

    async reject(): Promise<void> {
        const stageAwaiting = stageAwaitingReview(this.session.document);
        if (stageAwaiting === undefined) {
            return;
        }
        for (const suggestion of this.session.document.suggestions) {
            this.session.rejectTheSuggestion(suggestion.cellId);
        }
        this.session.changeTheDocument((document) => {
            const documentWithTheStageNotDone = withTheStageIn(
                document,
                stageAwaiting,
                STAGE_NOT_DONE,
            );
            return documentWithTheStageNotDone;
        });
        await this.session.writeTheDocumentToItsFile();
        await this.runTheNextStage();
    }

    suggestionRejected(cellId: string): void {
        const idsProposed = idsProposedInTheCheckpoint(this.session.document);
        if (!idsProposed.includes(cellId)) {
            return;
        }
        this.session.changeTheDocument((document) => {
            const cellsKept = document.cells.filter(
                (cell) => cell.uniqueId !== cellId,
            );
            const documentWithoutTheCell = document.withCells(cellsKept);
            const idsStillProposed = idsProposed.filter((id) => id !== cellId);
            const documentWithTheIdsStillProposed = withTheIdsProposed(
                documentWithoutTheCell,
                idsStillProposed,
            );
            return documentWithTheIdsStillProposed;
        });
    }

    async quit(): Promise<void> {
        await this.dropWhatTheStageAsks();
        for (const suggestion of this.session.document.suggestions) {
            this.session.rejectTheSuggestion(suggestion.cellId);
        }
        this.session.changeTheDocument(withoutTheCheckpoint);
        this.session.showNoStageRunning();
        await this.session.writeTheDocumentToItsFile();
    }

    async showWhereItStands(): Promise<void> {
        const path = this.session.uri.fsPath;
        let stageJob: StoryGeneration.StoryGenerationStageJob;
        try {
            stageJob = await Fetch.fetchFromServer<StoryGeneration.StoryGenerationStageJob>(
                `/generate/story/status?id=${encodeURIComponent(path)}`,
            );
        } catch {
            return;
        }
        if (stageJob.running) {
            this.session.showTheStageRunning(stageJob.progress);
            await this.followTheStage(path);
            if (this.session.isShownInItsEditor) {
                await this.showWhereItStands();
            }
            return;
        }
        const storyTheStageLeaves = stageJob.story;
        const stageAwaiting = stageAwaitingReview(this.session.document);
        const stages = stagesOf(this.session.document);
        const stageRun = stages.find((stage) => !stage.done);
        if (
            storyTheStageLeaves !== null &&
            stageAwaiting === undefined &&
            stageRun !== undefined
        ) {
            const suggestionsMade = await this.keepWhatTheStageAsksForReview(
                stageRun.name,
                storyTheStageLeaves,
            );
            if (suggestionsMade === 0) {
                await this.accept();
            }
        }
    }

    private async keepWhatTheStageAsksForReview(
        stageRun: string,
        storyTheStageLeaves: string,
    ): Promise<number> {
        const bytes = await vscode.workspace.fs.readFile(this.session.uri);
        const storyBeforeTheStage = new TextDecoder().decode(bytes);
        const documentBeforeTheStage = new Storydoc.Document(
            storyBeforeTheStage,
            this.session.document.path,
        );
        const documentTheStageLeaves = new Storydoc.Document(
            storyTheStageLeaves,
            this.session.document.path,
        );
        const documentWithTheSuggestions = withTheSuggestionsOfTheStage(
            documentBeforeTheStage,
            documentTheStageLeaves,
        );
        const cellsProposed = cellsProposedByTheStage(
            documentBeforeTheStage,
            documentTheStageLeaves,
        );
        const storyAwaitingReview = withTheStageAwaitingReview(
            documentWithTheSuggestions,
            stageRun,
            cellsProposed,
        );
        this.showWhatTheStageAsks(storyAwaitingReview);
        await this.session.writeTheDocumentToItsFile();
        await this.dropWhatTheStageAsks();
        return storyAwaitingReview.suggestions.length;
    }

    private async followTheStage(path: string): Promise<void> {
        try {
            await Jobs.awaitServerJob<StoryGeneration.StoryGenerationStageJob>(
                "/generate/story/status",
                path,
                (stageJob) => this.session.showTheStageRunning(stageJob.progress),
            );
        } catch (failure) {
            showTheFailureToGenerate(failure);
        }
        this.session.showNoStageRunning();
    }

    private async dropWhatTheStageAsks(): Promise<void> {
        try {
            await Fetch.fetchFromServer("/jobs/cancel", {
                path: this.session.document.path,
            });
        } catch {}
    }

    // Brings what the generation asks into view: the story as a stage leaves it,
    // to review, in the editor, which draws the part of authorship the stage
    // worked in itself.
    private showWhatTheStageAsks(storyAwaitingReview: Storydoc.Document): void {
        const serialized = storyAwaitingReview.serialize();
        this.session.importDocumentFromText(serialized);
    }
}
