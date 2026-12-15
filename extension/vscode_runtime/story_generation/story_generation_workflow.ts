import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as StoryGenerationProgressCell from "./story_generation_progress_cell";

const STAGES = ["concepts", "plots", "mesh", "scenes", "choices", "validity"];

export class StoryGenerationWorkflow
    implements AuthorFileSession.ContentManager
{
    constructor(
        private readonly progressCell: StoryGenerationProgressCell.StoryGenerationProgressCell,
    ) {}

    onAttached(): void {}

    onDetached(): void {}

    start(session: AuthorFileSession.AuthorFileSession): void {}

    stop(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((document) => {
            const progressCell = document.cellWithId(
                this.progressCell.uniqueId,
            ) as
                | StoryGenerationProgressCell.StoryGenerationProgressCell
                | undefined;
            if (progressCell !== undefined) {
                progressCell.isFinished = true;
            }
            return document;
        });
    }

    private step(session: AuthorFileSession.AuthorFileSession): void {
        // TODO:to be implemented
    }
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
