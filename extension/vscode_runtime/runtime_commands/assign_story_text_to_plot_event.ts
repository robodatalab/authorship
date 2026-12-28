import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

/** Makes the selected words the story text that tells one event of a plot. */
@CommandSerialization.registerCommand
export class AssignStoryTextToPlotEventCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
        private readonly cellId: string,
        private readonly startCharacterOffsetInCell: number,
        private readonly endCharacterOffsetInCell: number,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const storyWords = new StoryWordsIterator.StoryWordsIterator(story);
            const wordsAssigned = storyWords.rangeBetween(
                this.cellId,
                this.startCharacterOffsetInCell,
                this.endCharacterOffsetInCell,
            );
            const plot = story.cellWithId(this.annotationCellId);
            if (
                !(plot instanceof PlotCell.PlotCell) ||
                wordsAssigned === null
            ) {
                return story;
            }
            const event = plot.nodes.find(
                (node) => node.nodeId === this.nodeId,
            );
            if (event === undefined) {
                return story;
            }
            event.setStoryWordRange(wordsAssigned);
            return story;
        });
    }
}
