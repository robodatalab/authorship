import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";

export const SEND_DOCUMENT = "ready";

export class SendDocumentCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): SendDocumentCommand {
        const command = new SendDocumentCommand();
        return command;
    }

    invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): void {
        session.sendDocument();
    }
}
