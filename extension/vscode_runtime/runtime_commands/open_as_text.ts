import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class OpenAsTextCommand implements RuntimeCommand.RuntimeCommand {
    invoke(session: AuthorFileSession.AuthorFileSession): void {
        void vscode.commands.executeCommand(
            "vscode.openWith",
            session.uri,
            "default",
        );
    }
}
