import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class AddEdgeToPlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly fromNodeId: string,
        private readonly toNodeId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const nodeIds = plot.nodes.map((node) => node.nodeId);
            if (
                !nodeIds.includes(this.fromNodeId) ||
                !nodeIds.includes(this.toNodeId) ||
                this.fromNodeId === this.toNodeId
            ) {
                return story;
            }
            if (
                plot.edges.some(
                    (edge) =>
                        edge.fromNodeId === this.fromNodeId &&
                        edge.toNodeId === this.toNodeId,
                )
            ) {
                return story;
            }
            const edgeId = crypto.randomUUID();
            const edgeAdded = new PlotCell.PlotEdge(
                edgeId,
                this.fromNodeId,
                this.toNodeId,
            );
            const edges = [...plot.edges, edgeAdded];
            plot.setEdges(edges);
            return story;
        });
    }
}
