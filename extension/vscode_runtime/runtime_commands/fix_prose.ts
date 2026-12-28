import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Parser from "authordoc/storydoc/parser";

@CommandSerialization.registerCommand
export class FixProseCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly cellId: string,
        private readonly startCharacterOffsetInCell: number,
        private readonly endCharacterOffsetInCell: number,
        private readonly correctVersion: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const cell = story.cellWithId(this.cellId);
            if (!cell || this.correctVersion === "") {
                return story;
            }
            const cellText = cell.serialize();
            const prose = Parser.deserializeSource(cellText);
            const proseBefore = prose.slice(0, this.startCharacterOffsetInCell);
            const proseAfter = prose.slice(this.endCharacterOffsetInCell);
            const proseFixed = proseBefore + this.correctVersion + proseAfter;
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
