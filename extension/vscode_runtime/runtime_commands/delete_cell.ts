import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as StorySections from "authordoc/story_sections";
import type * as RuntimeCommand from "./runtime_command";

async function promptDeletionOfCellComposite(
    section: StorySections.Section<Cell.Cell>,
): Promise<boolean | undefined> {
    const DELETE_ALL = "Delete All";
    const ONLY_THIS_ONE = "Only This One";

    const numSectionCells = StorySections.sectionCells(section).length - 1;
    const title =
        section.cell instanceof PartCell.PartCell ||
        section.cell instanceof ChapterCell.ChapterCell
            ? section.cell.title
            : "";
    const answer = await vscode.window.showWarningMessage(
        `Delete “${title}” and the ${numSectionCells} ${numSectionCells === 1 ? "section" : "sections"} under it?`,
        {
            modal: true,
            detail: "Delete it alone and they stay where they are.",
        },
        DELETE_ALL,
        ONLY_THIS_ONE,
    );
    return answer === undefined ? undefined : answer === DELETE_ALL;
}

export const DELETE_CELL = "deleteCell";

export class DeleteCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    static deserialize(serialized: Record<string, unknown>): DeleteCellCommand {
        const cellId = serialized.cellId as string;
        const command = new DeleteCellCommand(cellId);
        return command;
    }

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const cellToDelete = session.document.cellWithId(this.cellId);
        if (!cellToDelete) {
            return;
        }

        const sections = StorySections.cellsBySection(session.document.cells);
        const sectionLocation = StorySections.findSectionLocation(
            sections,
            cellToDelete.uniqueId,
        )!;
        const childCells = sectionLocation.section.subsections.flatMap(
            (subsection) => StorySections.sectionCells(subsection),
        );

        const cellsToDelete = [cellToDelete];
        if (childCells.length > 0) {
            const deleteChildrenCells = await promptDeletionOfCellComposite(
                sectionLocation.section,
            );
            if (deleteChildrenCells) {
                for (const cell of childCells) {
                    cellsToDelete.push(cell);
                }
            }
        }

        const idsOfCellsToDelete = cellsToDelete.map((cell) => cell.uniqueId);
        session?.modifyDocument((story) => {
            const cellsKept = story.cells.filter(
                (cell) => !idsOfCellsToDelete.includes(cell.uniqueId),
            );
            story.setCells(cellsKept);
            return story;
        });
    }
}
