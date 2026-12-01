import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as StorySections from "authordoc/story_sections";
import type * as Storydoc from "authordoc/storydoc";
import type * as RuntimeCommand from "./runtime_command";

export function moveTheSection(
    story: Storydoc.Document,
    cellId: string,
    beforeCellId: string | null,
): Storydoc.Document {
    const sections = StorySections.cellsBySection(story.cells);
    const standing = StorySections.whereACellStands(sections, cellId);
    if (!standing) {
        return story;
    }
    const cellsHeld = StorySections.cellsWithinASection(standing.section);
    const idsHeld = cellsHeld.map((held) => held.uniqueId);
    if (beforeCellId !== null && idsHeld.includes(beforeCellId)) {
        return story;
    }
    const cellsLeft = story.cells.filter(
        (cell) => !idsHeld.includes(cell.uniqueId),
    );
    const lands =
        beforeCellId === null
            ? cellsLeft.length
            : cellsLeft.findIndex((cell) => cell.uniqueId === beforeCellId);
    if (lands === -1) {
        return story;
    }
    const cellsBefore = cellsLeft.slice(0, lands);
    const cellsAfter = cellsLeft.slice(lands);
    const cells = [...cellsBefore, ...cellsHeld, ...cellsAfter];
    const storyChanged = story.withCells(cells);
    return storyChanged;
}

export const MOVE_CELL = "moveCell";

export class MoveCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly cellId: string,
        private readonly beforeCellId: string | null,
    ) {}

    static deserialize(serialized: Record<string, unknown>): MoveCellCommand {
        const cellId = serialized.cellId as string;
        const beforeCellId = serialized.beforeCellId as string | null;
        const command = new MoveCellCommand(cellId, beforeCellId);
        return command;
    }

    invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): void {
        session.changeTheDocument((story) =>
            moveTheSection(story, this.cellId, this.beforeCellId),
        );
    }
}
