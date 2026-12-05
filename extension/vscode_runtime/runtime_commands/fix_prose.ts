import type * as AuthorFileSession from "../author_file_session";
import type * as RuntimeCommand from "./runtime_command";
import type * as CheckProse from "./check_prose";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Parser from "authordoc/storydoc/parser";

export const FIX_PROSE = "fixProse";

export class FixProseCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly error: CheckProse.ProseCheckError) {}

    static deserialize(serialized: Record<string, unknown>): FixProseCommand {
        const error = serialized as unknown as CheckProse.ProseCheckError;
        const command = new FixProseCommand(error);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const cell = story.cellWithId(this.error.cellId);
            if (!cell || this.error.correctVersion === "") {
                return story;
            }
            const cellText = cell.serialize();
            const prose = Parser.deserializeSource(cellText);
            const proseBefore = prose.slice(
                0,
                this.error.startCharacterOffsetInCell,
            );
            const proseAfter = prose.slice(this.error.endCharacterOffsetInCell);
            const proseFixed =
                proseBefore + this.error.correctVersion + proseAfter;
            const proseFix = CellTextChanged.CellTextChanged.fromTexts(
                cell.uniqueId,
                prose,
                proseFixed,
            );
            const storyFixed = proseFix.apply(story);
            return storyFixed;
        });
    }
}
