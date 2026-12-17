import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class OpenAsTextCommand implements VscodeCommandExecutor.RuntimeCommand {
    invoke(session: AuthorFileSession.AuthorFileSession): void {
        void vscode.commands.executeCommand(
            "vscode.openWith",
            session.uri,
            "default",
        );
    }
}
