import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";
import type * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as StorySections from "authordoc/story_sections";

const UNTITLED = "Untitled";
const UNDER_THE_PART = "    ";

function tableOfContentsOf(document: Storydoc.Document): string {
    return linesOfTheContents(StorySections.cellsBySection(document.cells), "").join("\n");
}

function linesOfTheContents(
    sections: StorySections.Section<Cell.Cell>[],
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
            section.subsections,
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

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const tableOfContents = tableOfContentsOf(session.document);
        session.modifyDocument((story) => {
            const cell = story.cellWithId(this.cellId);
            if (
                !(cell instanceof TableOfContentsCell.TableOfContentsCell)
            ) {
                return story;
            }
            cell.setTableOfContentsText(tableOfContents);
            return story;
        });
    }
}
