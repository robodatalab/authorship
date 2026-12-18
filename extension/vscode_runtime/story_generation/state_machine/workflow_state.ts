import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../../author_file_session";
import type * as StoryGenerationProgressCell from "../story_generation_progress_cell";

export const STAGES = [
    "concepts",
    "plots",
    "mesh",
    "scenes",
    "choices",
    "validity",
];

export interface WorkflowStateController {
    getProgressCell(
        document: Storydoc.Document,
    ): StoryGenerationProgressCell.StoryGenerationProgressCell;
    setState(
        state: WorkflowState | null,
        session: AuthorFileSession.AuthorFileSession,
    ): void;
    stop(session: AuthorFileSession.AuthorFileSession): void;
}

export interface WorkflowState {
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

type WorkflowStateType = new (stageId: string) => WorkflowState;

const REGISTERED_STATE_TYPES = new Map<
    StoryGenerationProgressCell.StoryGenerationStageState,
    WorkflowStateType
>();

export function register(
    stageState: StoryGenerationProgressCell.StoryGenerationStageState,
): (stateType: WorkflowStateType, context: ClassDecoratorContext) => void {
    function registerStateType(
        stateType: WorkflowStateType,
        _context: ClassDecoratorContext,
    ): void {
        REGISTERED_STATE_TYPES.set(stageState, stateType);
    }
    return registerStateType;
}

export function createWorkflowState(
    stageState: StoryGenerationProgressCell.StoryGenerationStageState,
    stageId: string,
): WorkflowState {
    const stateType = REGISTERED_STATE_TYPES.get(stageState) ?? null;
    if (stateType === null) {
        throw new Error(`No workflow state is registered for "${stageState}"`);
    }
    const state = new stateType(stageId);
    return state;
}
