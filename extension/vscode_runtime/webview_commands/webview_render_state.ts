import * as AuthorFileEditorCommandCards from "../../webview/author_editor/author_file_editor_command_cards";
import type * as CheckProse from "../runtime_commands/check_prose";
import type * as FindInTheDocument from "../runtime_commands/find_in_the_document";
import type * as StoryGeneration from "../story_generation/story_generation";
import type * as Cell from "authordoc/cells/cell";
import type * as Suggestion from "authordoc/suggestion";

export class WebviewRenderState {
    readonly cells: Cell.Cell[] = [];
    readonly timesTheHostWroteEachCell: Record<string, number> = {};
    readonly commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[] =
        AuthorFileEditorCommandCards.AUTHOR_FILE_EDITOR_COMMAND_CARDS;
    readonly proseErrors: CheckProse.ProseCheckError[] = [];
    readonly findMatches: FindInTheDocument.AuthorFileEditorFindMatch[] = [];
    readonly cellsBeingWritten: Record<string, number> = {};
    readonly wordsInEverySection: Record<string, number> = {};
    readonly wordsInTheDocument: number = 0;
    readonly storyGeneration: StoryGeneration.StoryGeneration | null = null;
    readonly suggestions: Suggestion.Suggestion[] = [];

    with(changed: Partial<WebviewRenderState>): WebviewRenderState {
        const newState = Object.assign(new WebviewRenderState(), this, changed);
        return newState;
    }

    incrementCellRevisions(
        cells: readonly Cell.Cell[],
    ): Record<string, number> {
        const timesTheHostWroteEachCell = { ...this.timesTheHostWroteEachCell };
        for (const cell of cells) {
            const timesBefore = timesTheHostWroteEachCell[cell.uniqueId] ?? 0;
            timesTheHostWroteEachCell[cell.uniqueId] = timesBefore + 1;
        }
        return timesTheHostWroteEachCell;
    }
}
