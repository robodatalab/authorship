import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class AssignStoryTextToPlotCommand implements RuntimeCommand.RuntimeCommand {
    constructor(
        private readonly annotationCellId: string,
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
            if (!(plot instanceof PlotCell.PlotCell) || wordsAssigned === null) {
                return story;
            }
            if (
                plot.nodes.some(
                    (node) =>
                        node.storyWordRange?.cellId === wordsAssigned.cellId &&
                        node.storyWordRange?.start === wordsAssigned.start &&
                        node.storyWordRange?.end === wordsAssigned.end,
                )
            ) {
                return story;
            }
            const nodeId = crypto.randomUUID();
            const nodeAdded = new PlotCell.PlotNode(nodeId, wordsAssigned);
            const nodes = [...plot.nodes, nodeAdded];
            plot.setNodes(nodes);
            return story;
        });
    }
}
