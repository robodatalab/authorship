import type * as vscode from "vscode";

import { Document } from "authordoc/storydoc";
import type { DocumentListener } from "../author_file_editor_session";
import type {
    StoryGeneration,
    StoryGenerationStageJob,
} from "../story_generation/story_generation";
import { storyGenerationOf } from "../story_generation/story_generation_workflow";
import { SetCellsBeingWrittenWebviewCommand } from "../webview_commands/set_cells_being_written";
import { SetStoryGenerationWebviewCommand } from "../webview_commands/set_story_generation";

export class AsyncJobStates implements DocumentListener {
    private readonly cellProgress = new Map<string, number>();
    private stageProgress: StoryGenerationStageJob["progress"] | null = null;
    private document = new Document("");

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onDocument(document: Document): void {
        this.document = document;
        this.sendStoryGeneration();
    }

    get storyGeneration(): StoryGeneration | null {
        const storyGeneration = storyGenerationOf(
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

    setStageProgress(progress: StoryGenerationStageJob["progress"]): void {
        this.stageProgress = progress;
        this.sendStoryGeneration();
    }

    clearStageProgress(): void {
        this.stageProgress = null;
        this.sendStoryGeneration();
    }

    sendStoryGeneration(): void {
        const storyGeneration = this.storyGeneration;
        const command = new SetStoryGenerationWebviewCommand(storyGeneration);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }

    private sendCellProgress(): void {
        const cellsBeingWritten = Object.fromEntries(this.cellProgress);
        const command = new SetCellsBeingWrittenWebviewCommand(
            cellsBeingWritten,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}
