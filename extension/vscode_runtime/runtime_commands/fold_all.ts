import type * as AuthorFileSession from "../author_file_session";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class FoldAllCommand implements VscodeCommandExecutor.RuntimeCommand {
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
