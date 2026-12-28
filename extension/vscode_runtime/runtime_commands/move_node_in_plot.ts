import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class MoveNodeInPlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
        private readonly inPlaceOfNodeId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const plotRearranged = plot.withNodeMovedTo(
                this.nodeId,
                this.inPlaceOfNodeId,
            );
            story.setCell(plotRearranged);
            return story;
        });
    }
}
