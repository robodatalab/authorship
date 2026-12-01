import * as vscode from "vscode";

import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";

export class SaveDocumentAsCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly destination: vscode.Uri) {}

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        await session.writeTheDocumentTo(this.destination);
    }
}
