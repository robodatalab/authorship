import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class FoldCellCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly cellId: string,
        private readonly folded: boolean,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const cell = story.cellWithId(this.cellId);
            if (!cell) {
                return story;
            }
            cell.setFolded(this.folded);
            return story;
        });
    }
}
