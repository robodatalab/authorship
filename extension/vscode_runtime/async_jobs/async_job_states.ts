import type * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import type * as StoryGeneration from "../story_generation/story_generation";
import * as StoryGenerationWorkflow from "../story_generation/story_generation_workflow";
import * as SetCellsBeingWritten from "../webview_commands/set_cells_being_written";
import * as SetStoryGeneration from "../webview_commands/set_story_generation";

export class AsyncJobStates implements AuthorFileSession.DocumentListener {
    private readonly cellProgress = new Map<string, number>();
    private stageProgress:
        StoryGeneration.StoryGenerationStageJob["progress"] | null = null;
    private document = new Storydoc.Document([]);

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    onDocument(document: Storydoc.Document): void {
        this.document = document;
        this.sendStoryGeneration();
    }

    get storyGeneration(): StoryGeneration.StoryGeneration | null {
        const storyGeneration = StoryGenerationWorkflow.storyGenerationOf(
            this.document,
            this.stageProgress,
        );
        return storyGeneration;
    }

    setCellProgress(cellId: string, progress: number): void {
        this.cellProgress.set(cellId, progress);
        this.sendCellProgress();
    }

    clearCellProgress(cellId: string): void {
        this.cellProgress.delete(cellId);
        this.sendCellProgress();
    }

    setStageProgress(
        progress: StoryGeneration.StoryGenerationStageJob["progress"],
    ): void {
        this.stageProgress = progress;
        this.sendStoryGeneration();
    }

    clearStageProgress(): void {
        this.stageProgress = null;
        this.sendStoryGeneration();
    }

    sendStoryGeneration(): void {
        const storyGeneration = this.storyGeneration;
        const command = new SetStoryGeneration.SetStoryGenerationWebviewCommand(
            storyGeneration,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }

    private sendCellProgress(): void {
        const cellsBeingWritten = Object.fromEntries(this.cellProgress);
        const command =
            new SetCellsBeingWritten.SetCellsBeingWrittenWebviewCommand(
                cellsBeingWritten,
            );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
