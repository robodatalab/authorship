import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

/**
 * Adds an event to the end of a plot's trajectory, with nothing said of it yet
 * and no story text to tell it. The id is the caller's, so that the caller can
 * select the event it asked for.
 */
@CommandSerialization.registerCommand
export class AddEventToPlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (
                !(plot instanceof PlotCell.PlotCell) ||
                plot.nodes.some((node) => node.nodeId === this.nodeId)
            ) {
                return story;
            }
            const eventAdded = new PlotCell.PlotNode(this.nodeId, null);
            const nodes = [...plot.nodes, eventAdded];
            plot.setNodes(nodes);
            return story;
        });
    }
}
