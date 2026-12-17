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
