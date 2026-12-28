import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class AddConceptToPlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
        private readonly conceptCellId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const concept = story.cellWithId(this.conceptCellId);
            if (!(concept instanceof SalientConceptCell.SalientConceptCell)) {
                return story;
            }
            const referenced = plot.concepts(story);
            if (
                referenced.some((cell) => cell.uniqueId === this.conceptCellId)
            ) {
                return story;
            }
            const concepts = [...referenced, concept];
            plot.setConcepts(concepts);
            return story;
        });
    }
}
