import type * as AuthorFileSession from "../author_file_session";
import * as Diff from "authordoc/diff";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class ApplyDiffCommand implements RuntimeCommand.RuntimeCommand {
    private readonly diffText: string;

    constructor(diff: Diff.AuthorDocDiff) {
        this.diffText = diff.serialize();
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const diff = Diff.AuthorDocDiff.deserialize(this.diffText);
        session.applyDiffFromWebview(diff);
    }
}
