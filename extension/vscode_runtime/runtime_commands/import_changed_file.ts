import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export class ImportChangedFileCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly savedText: string) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.importTheFileLeavingTheCellTheAuthorIsEditing(this.savedText);
    }
}
