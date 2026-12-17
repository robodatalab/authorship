import type * as AuthorFileSession from "../author_file_session";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as Parser from "authordoc/storydoc/parser";
import * as Storydoc from "authordoc/storydoc";

@CommandSerialization.registerCommand
export class InsertCellCommand implements VscodeCommandExecutor.RuntimeCommand {
    constructor(
        private readonly beforeCellId: string | null,
        private readonly cellKind: string,
    ) {}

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
