import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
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
