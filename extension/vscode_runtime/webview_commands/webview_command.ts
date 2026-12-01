import * as UpdateCells from "./update_cells";
import * as SetCellsBeingWritten from "./set_cells_being_written";
import * as SetAllCells from "./set_all_cells";
import * as SetFindMatches from "./set_find_matches";
import * as SetProseErrors from "./set_prose_errors";
import * as SetStoryGeneration from "./set_story_generation";
import * as SetSuggestions from "./set_suggestions";
import type * as WebviewRenderState from "./webview_render_state";
import * as SetWordCounts from "./set_word_counts";

export interface WebviewCommand {
    serialize(): Record<string, unknown>;
    integrate(
        state: WebviewRenderState.WebviewRenderState,
    ): WebviewRenderState.WebviewRenderState;
}

const WEBVIEW_COMMAND_DESERIALIZERS = new Map<
    string,
    (serialized: Record<string, unknown>) => WebviewCommand
>([
    [
        SetAllCells.SET_ALL_CELLS,
        SetAllCells.SetAllCellsWebviewCommand.deserialize,
    ],
    [
        UpdateCells.UPDATE_CELLS,
        UpdateCells.UpdateCellsWebviewCommand.deserialize,
    ],
    [
        SetProseErrors.SET_PROSE_ERRORS,
        SetProseErrors.SetProseErrorsWebviewCommand.deserialize,
    ],
    [
        SetFindMatches.SET_FIND_MATCHES,
        SetFindMatches.SetFindMatchesWebviewCommand.deserialize,
    ],
    [
        SetCellsBeingWritten.SET_CELLS_BEING_WRITTEN,
        SetCellsBeingWritten.SetCellsBeingWrittenWebviewCommand.deserialize,
    ],
    [
        SetWordCounts.SET_WORD_COUNTS,
        SetWordCounts.SetWordCountsWebviewCommand.deserialize,
    ],
    [
        SetStoryGeneration.SET_STORY_GENERATION,
        SetStoryGeneration.SetStoryGenerationWebviewCommand.deserialize,
    ],
    [
        SetSuggestions.SET_SUGGESTIONS,
        SetSuggestions.SetSuggestionsWebviewCommand.deserialize,
    ],
]);

export function deserializeWebviewCommand(
    serialized: Record<string, unknown>,
): WebviewCommand {
    const type = serialized.type as string;
    const deserialize = WEBVIEW_COMMAND_DESERIALIZERS.get(type);
    if (!deserialize) {
        throw new Error(`No webview command has the type "${type}"`);
    }
    const command = deserialize(serialized);
    return command;
}
