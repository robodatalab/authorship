import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

export const ASSIGN_STORY_TEXT_TO_SALIENT_CONCEPT =
    "assignStoryTextToSalientConcept";

@CommandSerialization.registerCommand
export class AssignStoryTextToSalientConceptCommand
    implements RuntimeCommand.RuntimeCommand
{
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
            const annotation = story.cellWithId(this.annotationCellId);
            if (
                !(
                    annotation instanceof SalientConceptCell.SalientConceptCell
                ) ||
                wordsAssigned === null
            ) {
                return story;
            }
            if (
                annotation.references.some(
                    (reference) =>
                        reference.storyWordRange.cellId ===
                            wordsAssigned.cellId &&
                        reference.storyWordRange.start ===
                            wordsAssigned.start &&
                        reference.storyWordRange.end === wordsAssigned.end,
                )
            ) {
                return story;
            }
            const referenceId = crypto.randomUUID();
            const referenceAdded =
                new SalientConceptCell.SalientConceptReference(
                    referenceId,
                    wordsAssigned,
                );
            const references = [...annotation.references, referenceAdded];
            annotation.setReferences(references);
            return story;
        });
    }
}
