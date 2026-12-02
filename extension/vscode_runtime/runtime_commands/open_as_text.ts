import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";

export const OPEN_AS_TEXT = "openAsText";

export class OpenAsTextCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): OpenAsTextCommand {
        const command = new OpenAsTextCommand();
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        void vscode.commands.executeCommand(
            "vscode.openWith",
            session.uri,
            "default",
        );
    }
}
