import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export const INVOKE_NAMED_COMMAND = "invoke";

export class InvokeNamedCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly command: RuntimeCommand.RuntimeCommand) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        void this.command.invoke(session);
    }
}
