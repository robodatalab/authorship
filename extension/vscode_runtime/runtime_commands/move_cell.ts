import type * as AuthorFileSession from "../author_file_session";
import * as StorySections from "authordoc/story_sections";
import * as Storydoc from "authordoc/storydoc";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

export function moveTheSection(
    story: Storydoc.Document,
    cellId: string,
    beforeCellId: string | null,
): Storydoc.Document {
    const sections = StorySections.cellsBySection(story.cells);
    const standing = StorySections.findSectionLocation(sections, cellId);
    if (!standing) {
        return story;
    }
    const cellsHeld = StorySections.sectionCells(standing.section);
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
    const storyChanged = Storydoc.Document.fromCells(cells, story.path);
    return storyChanged;
}

@CommandSerialization.registerCommand
export class MoveCellCommand implements VscodeCommandExecutor.RuntimeCommand {
    constructor(
        private readonly cellId: string,
        private readonly beforeCellId: string | null,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) =>
            moveTheSection(story, this.cellId, this.beforeCellId),
        );
    }
}
