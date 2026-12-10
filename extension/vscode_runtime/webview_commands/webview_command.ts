import * as UpdateCells from "./update_cells";
import * as DeleteJobProgress from "./delete_job_progress";
import * as SetJobProgress from "./set_job_progress";
import * as SetAllCells from "./set_all_cells";
import * as SetFindMatches from "./set_find_matches";
import * as SetProseErrors from "./set_prose_errors";
import * as SetStoryGeneration from "./set_story_generation";
import type * as WebviewRenderState from "../webview_render_state";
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
        SetJobProgress.SET_JOB_PROGRESS,
        SetJobProgress.SetJobProgressWebviewCommand.deserialize,
    ],
    [
        DeleteJobProgress.DELETE_JOB_PROGRESS,
        DeleteJobProgress.DeleteJobProgressWebviewCommand.deserialize,
    ],
    [
        SetWordCounts.SET_WORD_COUNTS,
        SetWordCounts.SetWordCountsWebviewCommand.deserialize,
    ],
    [
        SetStoryGeneration.SET_STORY_GENERATION,
        SetStoryGeneration.SetStoryGenerationWebviewCommand.deserialize,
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
