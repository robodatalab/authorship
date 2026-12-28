import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import type * as Storydoc from "authordoc/storydoc";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

// What of an event the author can say, and how each is said of it.
const SAID_OF_AN_EVENT: Record<
    string,
    (event: PlotCell.PlotNode, said: string, story: Storydoc.Document) => void
> = {
    summary: (event, said) => event.setSummary(said),
    timestamp: (event, said) => event.setTimestamp(said),
    place: (event, said, story) => {
        const referenced = story.cellWithId(said);
        const place =
            referenced instanceof PlaceCell.PlaceCell ? referenced : null;
        event.setPlace(place);
    },
};

/**
 * Says one thing of one event of a plot — its summary, its timestamp or the id
 * of its place — in the plot as the document has it now, so that nothing else
 * said of the plot since the page last drew it is undone.
 */
@CommandSerialization.registerCommand
export class ChangePlotEventCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
        private readonly said: string,
        private readonly field: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const sayIt = SAID_OF_AN_EVENT[this.field];
        if (sayIt === undefined) {
            return;
        }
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
            sayIt(event, this.said, story);
            return story;
        });
    }
}
