import type * as AuthorFileSession from "../author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class RemoveEdgeFromPlotCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly edgeId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const edgesKept = plot.edges.filter(
                (edge) => edge.edgeId !== this.edgeId,
            );
            plot.setEdges(edgesKept);
            return story;
        });
    }
}
