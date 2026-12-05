import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export class RevertDocumentCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        await session.readTheDocumentBackFromItsFile();
    }
}
