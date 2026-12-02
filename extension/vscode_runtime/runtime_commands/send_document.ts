import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export const SEND_DOCUMENT = "ready";

export class SendDocumentCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): SendDocumentCommand {
        const command = new SendDocumentCommand();
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.sendDocument();
    }
}
