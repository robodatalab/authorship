import type * as AuthorFileEditorSession from "../author_file_editor_session";
import type * as RuntimeCommand from "./runtime_command";

export const INVOKE_NAMED_COMMAND = "invoke";

export class InvokeNamedCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly command: RuntimeCommand.RuntimeCommand) {}

    invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): void {
        void this.command.invoke(session);
    }
}
