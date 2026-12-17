import type * as AuthorFileSession from "../author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

/** Leaves one event of a plot told by no story text, the event itself kept. */
@CommandSerialization.registerCommand
export class RemoveStoryTextFromPlotEventCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const event = plot.nodes.find(
                (node) => node.nodeId === this.nodeId,
            );
            if (event === undefined) {
                return story;
            }
            event.setStoryWordRange(null);
            return story;
        });
    }
}
