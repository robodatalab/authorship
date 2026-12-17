import type * as AuthorFileSession from "../author_file_session";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as MoveCell from "./move_cell";

@CommandSerialization.registerCommand
export class MovePlaceCommand implements VscodeCommandExecutor.RuntimeCommand {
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
