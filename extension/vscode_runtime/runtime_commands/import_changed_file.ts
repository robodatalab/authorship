import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";

export class ImportChangedFileCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly savedText: string) {}

    invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): void {
        session.importTheFileLeavingTheCellTheAuthorIsEditing(this.savedText);
    }
}
