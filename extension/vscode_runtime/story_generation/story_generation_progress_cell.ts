import * as Cell from "authordoc/storydoc/cell";
import * as CellRegistry from "authordoc/storydoc/cell_registry";
import * as Parser from "authordoc/storydoc/parser";

export const STORY_GENERATION_PROGRESS = "GeneratedDocumentCheckpoint";

const STAGE_LINE = "stage: ";

const GENERATED_CELLS_LINE = "proposed by the stage: ";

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
        readonly stages: readonly StoryGenerationStage[] = [],
        readonly generatedCellIds: readonly string[] = [],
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

    protected serializeImpl(): string {
        const stageLines = this.stages.map(
            (stage) =>
                `${STAGE_LINE}${stage.name}${STATE_SEPARATOR}${stage.state}`,
        );
        const cellIds = this.generatedCellIds.join(CELL_ID_SEPARATOR);
        const generatedCellsLines =
            this.generatedCellIds.length === 0
                ? []
                : [`${GENERATED_CELLS_LINE}${cellIds}`];
        const finishedLines = this.isFinishedFlag
            ? [FINISHED_LINE]
            : [UNFINISHED_LINE];
        const lines = [...stageLines, ...generatedCellsLines, ...finishedLines];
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
        const generatedCellIds = deserializeGeneratedCellIds(lines);
        const isFinished = lines.includes(FINISHED_LINE);
        const folded = Parser.deserializeFolded(text);
        const uniqueId = Parser.deserializeUniqueId(text);
        const progressCell = new StoryGenerationProgressCell(
            stages,
            generatedCellIds,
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

function deserializeGeneratedCellIds(lines: string[]): string[] {
    const line = lines.find((written) =>
        written.startsWith(GENERATED_CELLS_LINE),
    );
    if (line === undefined) {
        return [];
    }
    const cellIds = line.slice(GENERATED_CELLS_LINE.length);
    const generatedCellIds = cellIds.split(CELL_ID_SEPARATOR);
    return generatedCellIds;
}
