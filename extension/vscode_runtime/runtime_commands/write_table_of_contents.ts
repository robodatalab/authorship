import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";
import type * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/cells/cell";
import * as ChapterCell from "authordoc/cells/chapter_cell";
import * as PartCell from "authordoc/cells/part_cell";
import * as TableOfContentsCell from "authordoc/cells/table_of_contents_cell";
import * as StorySections from "authordoc/story_sections";

const UNTITLED = "Untitled";
const UNDER_THE_PART = "    ";

function tableOfContentsOf(document: Storydoc.Document): string {
    return linesOfTheContents(StorySections.cellsBySection(document.cells), "").join("\n");
}

function linesOfTheContents(
    sections: StorySections.CellsInASection<Cell.Cell>[],
    indent: string,
): string[] {
    return sections.flatMap((section) => {
        if (section.cell instanceof ChapterCell.ChapterCell) {
            return [`${indent}1. ${section.cell.title || UNTITLED}`];
        }
        if (!(section.cell instanceof PartCell.PartCell)) {
            return [];
        }
        const listed = `${indent}1. ${section.cell.title || UNTITLED}`;
        const listedWithin = linesOfTheContents(
            section.within,
            `${indent}${UNDER_THE_PART}`,
        );
        return [listed, ...listedWithin];
    });
}

export const WRITE_TABLE_OF_CONTENTS = "writeTableOfContents";

export class WriteTableOfContentsCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): WriteTableOfContentsCommand {
        const cellId = serialized.cellId as string;
        const command = new WriteTableOfContentsCommand(cellId);
        return command;
    }

    invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): void {
        const tableOfContents = tableOfContentsOf(session.document);
        session.changeTheDocument((story) => {
            const cell = story.cellWithId(this.cellId);
            if (!cell) {
                return story;
            }
            const cellRewritten = cell.withSource(tableOfContents);
            const storyChanged = story.withCell(cellRewritten);
            return storyChanged;
        });
    }
}
