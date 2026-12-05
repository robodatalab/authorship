import type * as AuthorFileSession from "../author_file_session";
import * as Storydoc from "authordoc/storydoc";
import type * as RuntimeCommand from "./runtime_command";

export const REPLACE_CELL = "replaceCell";

export class ReplaceCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cell: string) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): ReplaceCellCommand {
        const cell = serialized.cell as string;
        const command = new ReplaceCellCommand(cell);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const cellDocument = Storydoc.Document.deserialize(this.cell);
        const [cellReplacing] = cellDocument.cells;
        session.modifyDocument((story) => {
            story.setCell(cellReplacing);
            return story;
        });
    }
}
