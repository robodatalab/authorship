import type * as AuthorFileSession from "../author_file_session";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class ReviewTheSuggestionCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    constructor(
        private readonly cellId: string,
        private readonly verdict: string,
    ) {}

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        if (this.verdict === "accept") {
            session.modifyDocument((document) => {
                const cell = document.cellWithId(this.cellId);
                cell?.acceptSuggestion();
                return document;
            });
        } else {
            session.modifyDocument((document) => {
                const cell = document.cellWithId(this.cellId);
                cell?.rejectSuggestion();
                return document;
            });
        }
        await session.save(session.uri);
    }
}
