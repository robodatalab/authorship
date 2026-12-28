import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

/**
 * Gives a plot a new overview, in the plot as the document has it now, so that
 * its events — whatever was said of them since the page last drew the plot —
 * are kept.
 */
@CommandSerialization.registerCommand
export class RedescribePlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly overview: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            plot.setOverview(this.overview);
            return story;
        });
    }
}
