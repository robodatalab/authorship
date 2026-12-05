import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export const FOLD_ALL = "foldAll";
export const UNFOLD_ALL = "unfoldAll";

export class FoldAllCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly folded: boolean) {}

    static deserializeFoldAll(): FoldAllCommand {
        const command = new FoldAllCommand(true);
        return command;
    }

    static deserializeUnfoldAll(): FoldAllCommand {
        const command = new FoldAllCommand(false);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            for (const cell of story.cells) {
                cell.setFolded(this.folded);
            }
            return story;
        });
    }
}
