import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as Parser from "authordoc/storydoc/parser";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import * as WriteBlurb from "./write_blurb";
import * as WriteStorySoFar from "./write_story_so_far";
import * as WriteTableOfContents from "./write_table_of_contents";

const COMMAND_THAT_WRITES_EACH_CELL_KIND = new Map<
    string,
    (cellId: string) => RuntimeCommand.RuntimeCommand
>([
    [BlurbCell.BLURB, (cellId) => new WriteBlurb.WriteBlurbCommand(cellId)],
    [
        RecapCell.RECAP,
        (cellId) => new WriteStorySoFar.WriteStorySoFarCommand(cellId),
    ],
    [
        TableOfContentsCell.TABLE_OF_CONTENTS,
        (cellId) =>
            new WriteTableOfContents.WriteTableOfContentsCommand(cellId),
    ],
]);

@CommandSerialization.registerCommand
export class RunAllCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const queued: {
            cellId: string;
            command: RuntimeCommand.RuntimeCommand;
        }[] = [];
        for (const cell of session.document.cells) {
            const cellText = cell.serialize();
            const cellKind = Parser.deserializeKind(cellText);
            const commandThatWritesIt =
                COMMAND_THAT_WRITES_EACH_CELL_KIND.get(cellKind);
            if (commandThatWritesIt) {
                const command = commandThatWritesIt(cell.uniqueId);
                queued.push({ cellId: cell.uniqueId, command });
            }
        }
        for (const { cellId, command } of queued) {
            if (session.document.cellWithId(cellId)) {
                await command.invoke(session);
            }
        }
    }
}
