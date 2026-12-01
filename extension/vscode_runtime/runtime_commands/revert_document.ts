import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";

export class RevertDocumentCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        await session.readTheDocumentBackFromItsFile();
    }
}
