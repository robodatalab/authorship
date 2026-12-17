import type * as AuthorFileSession from "../author_file_session";
import * as Storydoc from "authordoc/storydoc";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class ReplaceCellCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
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
