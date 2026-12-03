import type * as AuthorFileSession from "../author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import type * as RuntimeCommand from "./runtime_command";

export const REMOVE_NODE_FROM_PLOT = "removeNodeFromPlot";

export class RemoveNodeFromPlotCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): RemoveNodeFromPlotCommand {
        const annotationCellId = serialized.annotationCellId as string;
        const nodeId = serialized.nodeId as string;
        const command = new RemoveNodeFromPlotCommand(annotationCellId, nodeId);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const nodesKept = plot.nodes.filter(
                (node) => node.nodeId !== this.nodeId,
            );
            const edgesKept = plot.edges.filter(
                (edge) =>
                    edge.fromNodeId !== this.nodeId &&
                    edge.toNodeId !== this.nodeId,
            );
            plot.setNodes(nodesKept);
            plot.setEdges(edgesKept);
            return story;
        });
    }
}
