import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import * as MoveCell from "./move_cell";

@CommandSerialization.registerCommand
export class MovePlaceCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly placeCellId: string,
        private readonly beforeCellId: string | null,
        private readonly parentCellId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const place = story.cellWithId(this.placeCellId);
            if (!(place instanceof PlaceCell.PlaceCell)) {
                return story;
            }
            const named = story.cellWithId(this.parentCellId);
            const parent = named instanceof PlaceCell.PlaceCell ? named : null;
            place.setParent(parent);
            const storyChanged = MoveCell.moveTheSection(
                story,
                this.placeCellId,
                this.beforeCellId,
            );
            return storyChanged;
        });
    }
}
