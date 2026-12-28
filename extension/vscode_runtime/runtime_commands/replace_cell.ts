import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as Storydoc from "authordoc/storydoc";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class ReplaceCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly cell: string) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const cellDocument = Storydoc.Document.deserialize(this.cell);
        const [cellReplacing] = cellDocument.cells;
        session.modifyDocument((story) => {
            story.setCell(cellReplacing);
            return story;
        });
    }
}
