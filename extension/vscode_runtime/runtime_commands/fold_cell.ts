import type * as AuthorFileSession from "../author_file_session";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class FoldCellCommand implements VscodeCommandExecutor.RuntimeCommand {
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
