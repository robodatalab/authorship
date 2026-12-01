import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as BlurbCell from "authordoc/cells/blurb_cell";
import * as RecapCell from "authordoc/cells/recap_cell";
import * as TableOfContentsCell from "authordoc/cells/table_of_contents_cell";
import type * as RuntimeCommand from "./runtime_command";
import * as WriteBlurb from "./write_blurb";
import * as WriteStorySoFar from "./write_story_so_far";
import * as WriteTableOfContents from "./write_table_of_contents";

export const RUN_ALL = "runAll";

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

export class RunAllCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): RunAllCommand {
        const command = new RunAllCommand();
        return command;
    }

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        const queued: {
            cellId: string;
            command: RuntimeCommand.RuntimeCommand;
        }[] = [];
        for (const cell of session.document.cells) {
            const commandThatWritesIt = COMMAND_THAT_WRITES_EACH_CELL_KIND.get(
                cell.kind,
            );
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
