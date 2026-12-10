import type * as AsyncJobProgressTracker from "./async_jobs/async_job_progress_tracker";
import type * as CheckProse from "./runtime_commands/check_prose";
import type * as FindInTheDocument from "./runtime_commands/find_in_the_document";
import type * as StoryGeneration from "./story_generation/story_generation";
import type * as Cell from "authordoc/storydoc/cell";

export interface RenderedCell {
    kind: string;
    markdown: string;
    title: string;
    properties: Readonly<Record<string, string>>;
}

export class RenderedDocument {
    cells: RenderedCell[] = [];
    cellRevisionCounter: Record<string, number> = {};

    incrementCellRevisions(
        cells: readonly Cell.Cell[],
    ): Record<string, number> {
        const cellRevisionCounter = { ...this.cellRevisionCounter };
        for (const cell of cells) {
            const timesBefore = cellRevisionCounter[cell.uniqueId] ?? 0;
            cellRevisionCounter[cell.uniqueId] = timesBefore + 1;
        }
        return cellRevisionCounter;
    }
}

export class WebviewRenderState {
    readonly proseErrors: CheckProse.ProseCheckError[] = [];
    readonly findMatches: FindInTheDocument.AuthorFileEditorFindMatch[] = [];
    readonly jobProgress: Record<string, AsyncJobProgressTracker.JobProgress> =
        {};
    readonly wordsInEverySection: Record<string, number> = {};
    readonly wordsInTheDocument: number = 0;
    readonly storyGeneration: StoryGeneration.StoryGeneration | null = null;

    with(changed: Partial<WebviewRenderState>): WebviewRenderState {
        const newState = Object.assign(new WebviewRenderState(), this, changed);
        return newState;
    }
}
