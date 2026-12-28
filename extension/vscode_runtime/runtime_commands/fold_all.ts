import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class FoldAllCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly folded: boolean) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            for (const cell of story.cells) {
                cell.setFolded(this.folded);
            }
            return story;
        });
    }
}
