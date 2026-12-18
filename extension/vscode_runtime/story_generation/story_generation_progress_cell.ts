import * as Cell from "authordoc/storydoc/cell";
import * as CellRegistry from "authordoc/storydoc/cell_registry";
import * as Parser from "authordoc/storydoc/parser";

export const STORY_GENERATION_PROGRESS = "GeneratedDocumentCheckpoint";

const STAGE_LINE = "stage: ";

const ADDED_CELLS_LINE = "added by the stage: ";

const CHANGED_CELLS_LINE = "changed by the stage: ";

const STATE_SEPARATOR = ": ";

const CELL_ID_SEPARATOR = ", ";

const FINISHED_LINE = "finished: True";

const UNFINISHED_LINE = "finished: False";

export enum StoryGenerationStageState {
    Done = "True",
    AwaitingReview = "Review",
    NotDone = "False",
}

export class StoryGenerationStage {
    constructor(
        readonly name: string,
        readonly state: StoryGenerationStageState,
    ) {}
}

@CellRegistry.register(STORY_GENERATION_PROGRESS)
export class StoryGenerationProgressCell extends Cell.Cell {
    constructor(
        public stages: readonly StoryGenerationStage[] = [],
        public addedCells: readonly string[] = [],
        public changedCells: readonly string[] = [],
        private folded: boolean = false,
        private isFinishedFlag: boolean = false,
        uniqueId: string = crypto.randomUUID(),
    ) {
        super(uniqueId);
    }

    getFolded(): boolean {
        return this.folded;
    }

    setFolded(folded: boolean): void {
        this.folded = folded;
    }

    get isFinished(): boolean {
        return this.isFinishedFlag;
    }

    set isFinished(val: boolean) {
        this.isFinishedFlag = val;
    }

    activeStageId(stageIds: readonly string[]): string | null {
        const activeStageId =
            stageIds.find((stageId) => {
                const stage = this.stages.find(
                    (written) => written.name === stageId,
                );
                const isDone = stage?.state === StoryGenerationStageState.Done;
                return !isDone;
            }) ?? null;
        return activeStageId;
    }

    getStageState(stageId: string): StoryGenerationStageState {
        const stage = this.stages.find((written) => written.name === stageId);
        const stageState = stage?.state ?? StoryGenerationStageState.NotDone;
        return stageState;
    }

    setStageState(stageId: string, state: StoryGenerationStageState): void {
        const stage = new StoryGenerationStage(stageId, state);
        const isWritten = this.stages.some(
            (written) => written.name === stageId,
        );
        const stagesWithItsLine = this.stages.map((written) =>
            written.name === stageId ? stage : written,
        );
        this.stages = isWritten ? stagesWithItsLine : [...this.stages, stage];
    }

    protected serializeImpl(): string {
        const stageLines = this.stages.map(
            (stage) =>
                `${STAGE_LINE}${stage.name}${STATE_SEPARATOR}${stage.state}`,
        );
        const addedCellsLines = serializeCellIds(
            ADDED_CELLS_LINE,
            this.addedCells,
        );
        const changedCellsLines = serializeCellIds(
            CHANGED_CELLS_LINE,
            this.changedCells,
        );
        const finishedLines = this.isFinishedFlag
            ? [FINISHED_LINE]
            : [UNFINISHED_LINE];
        const lines = [
            ...stageLines,
            ...addedCellsLines,
            ...changedCellsLines,
            ...finishedLines,
        ];
        const source = lines.join("\n");
        const text = Parser.serializeCell(
            STORY_GENERATION_PROGRESS,
            this.uniqueId,
            {},
            this.folded,
            source,
        );
        return text;
    }

    protected static deserializeImpl(
        text: string,
    ): StoryGenerationProgressCell {
        const kind = Parser.deserializeKind(text);
        if (kind !== STORY_GENERATION_PROGRESS) {
            throw new Error(
                `No "${STORY_GENERATION_PROGRESS}" cell is written as "${kind}"`,
            );
        }
        const source = Parser.deserializeSource(text);
        const lines = source.split("\n");
        const stages = deserializeStages(lines);
        const addedCells = deserializeCellIds(lines, ADDED_CELLS_LINE);
        const changedCells = deserializeCellIds(lines, CHANGED_CELLS_LINE);
        const isFinished = lines.includes(FINISHED_LINE);
        const folded = Parser.deserializeFolded(text);
        const uniqueId = Parser.deserializeUniqueId(text);
        const progressCell = new StoryGenerationProgressCell(
            stages,
            addedCells,
            changedCells,
            folded,
            isFinished,
            uniqueId,
        );
        return progressCell;
    }
}

function deserializeStages(lines: string[]): StoryGenerationStage[] {
    const stages: StoryGenerationStage[] = [];
    const states = Object.values(StoryGenerationStageState);
    for (const line of lines) {
        if (!line.startsWith(STAGE_LINE)) {
            continue;
        }
        const written = line.slice(STAGE_LINE.length);
        const separatorAt = written.lastIndexOf(STATE_SEPARATOR);
        const name = written.slice(0, separatorAt);
        const writtenState = written.slice(
            separatorAt + STATE_SEPARATOR.length,
        );
        const state = states.find((stageState) => stageState === writtenState);
        if (state !== undefined) {
            const stage = new StoryGenerationStage(name, state);
            stages.push(stage);
        }
    }
    return stages;
}

function serializeCellIds(
    linePrefix: string,
    cellIds: readonly string[],
): string[] {
    if (cellIds.length === 0) {
        return [];
    }
    const writtenCellIds = cellIds.join(CELL_ID_SEPARATOR);
    const line = `${linePrefix}${writtenCellIds}`;
    return [line];
}

function deserializeCellIds(lines: string[], linePrefix: string): string[] {
    const line = lines.find((written) => written.startsWith(linePrefix));
    if (line === undefined) {
        return [];
    }
    const writtenCellIds = line.slice(linePrefix.length);
    const cellIds = writtenCellIds.split(CELL_ID_SEPARATOR);
    return cellIds;
}
