import * as vscode from "vscode";

import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export class SaveDocumentAsCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly destination: vscode.Uri) {}

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        await session.writeTheDocumentTo(this.destination);
    }
}
