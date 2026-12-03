import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";
import * as Parser from "authordoc/storydoc/parser";
import * as Storydoc from "authordoc/storydoc";

export const INSERT_CELL = "insertCell";

export class InsertCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly beforeCellId: string | null,
        private readonly cellKind: string,
    ) {}

    static deserialize(serialized: Record<string, unknown>): InsertCellCommand {
        const beforeCellId = serialized.beforeCellId as string | null;
        const cellKind = serialized.cellKind as string;
        const command = new InsertCellCommand(beforeCellId, cellKind);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const blankCellId = crypto.randomUUID();
        const blankCellText = Parser.serializeCell(
            this.cellKind,
            blankCellId,
            {},
            false,
            "",
        );
        const blankCellDocument = Storydoc.Document.deserialize(blankCellText);
        const [blankCell] = blankCellDocument.cells;
        session.modifyDocument((story) => {
            const cells = [...story.cells];
            const beforeCellIndex = cells.findIndex(
                (cell) => cell.uniqueId === this.beforeCellId,
            );
            const insertedAt =
                beforeCellIndex === -1 ? cells.length : beforeCellIndex;
            cells.splice(insertedAt, 0, blankCell);
            story.setCells(cells);
            return story;
        });
    }
}
