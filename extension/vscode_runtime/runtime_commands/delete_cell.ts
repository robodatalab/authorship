import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/cells/cell";
import * as ChapterCell from "authordoc/cells/chapter_cell";
import * as PartCell from "authordoc/cells/part_cell";
import * as StorySections from "authordoc/story_sections";
import type * as RuntimeCommand from "./runtime_command";

const EVERYTHING_UNDER_IT = "Delete All";
const THE_CELL_ALONE = "Only This One";

async function theAuthorWantsTheWholeSectionGone(
    section: StorySections.CellsInASection<Cell.Cell>,
): Promise<boolean | undefined> {
    const held = StorySections.cellsWithinASection(section).length - 1;
    const title =
        section.cell instanceof PartCell.PartCell ||
        section.cell instanceof ChapterCell.ChapterCell
            ? section.cell.title
            : "";
    const answer = await vscode.window.showWarningMessage(
        `Delete “${title}” and the ${held} ${held === 1 ? "section" : "sections"} under it?`,
        {
            modal: true,
            detail: "Delete it alone and they stay where they are.",
        },
        EVERYTHING_UNDER_IT,
        THE_CELL_ALONE,
    );
    return answer === undefined ? undefined : answer === EVERYTHING_UNDER_IT;
}

export const DELETE_CELL = "deleteCell";

export class DeleteCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cellId: string) {}

    static deserialize(serialized: Record<string, unknown>): DeleteCellCommand {
        const cellId = serialized.cellId as string;
        const command = new DeleteCellCommand(cellId);
        return command;
    }

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        const standing = StorySections.whereACellStands(
            StorySections.cellsBySection(session.documentAsSuggested.cells),
            this.cellId,
        );
        if (!standing) {
            return;
        }

        if (standing.section.within.length === 0) {
            session?.changeTheDocument((story) => {
                const cellsKept = story.cells.filter(
                    (cell) => cell.uniqueId !== this.cellId,
                );
                const storyKept = story.withCells(cellsKept);
                return storyKept;
            });
            return;
        }
        const withEverythingUnderIt = await theAuthorWantsTheWholeSectionGone(
            standing.section,
        );
        if (withEverythingUnderIt === undefined) {
            return;
        }
        if (withEverythingUnderIt) {
            session?.changeTheDocument((story) =>
                StorySections.removeTheSection(story, this.cellId),
            );
            return;
        }
        session?.changeTheDocument((story) => {
            const cellsKept = story.cells.filter(
                (cell) => cell.uniqueId !== this.cellId,
            );
            const storyKept = story.withCells(cellsKept);
            return storyKept;
        });
    }
}
