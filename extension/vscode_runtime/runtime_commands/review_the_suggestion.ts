import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";

export const REVIEW_THE_SUGGESTION = "reviewTheSuggestion";

export class ReviewTheSuggestionCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly cellId: string,
        private readonly verdict: string,
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): ReviewTheSuggestionCommand {
        const cellId = serialized.cellId as string;
        const verdict = serialized.verdict as string;
        const command = new ReviewTheSuggestionCommand(cellId, verdict);
        return command;
    }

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
