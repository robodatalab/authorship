import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class AddConceptToCharacterCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly characterCellId: string,
        private readonly conceptCellId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const character = story.cellWithId(this.characterCellId);
            if (!(character instanceof CharacterCell.CharacterCell)) {
                return story;
            }
            const concept = story.cellWithId(this.conceptCellId);
            if (!(concept instanceof SalientConceptCell.SalientConceptCell)) {
                return story;
            }
            const referenced = character.concepts(story);
            if (
                referenced.some((cell) => cell.uniqueId === this.conceptCellId)
            ) {
                return story;
            }
            const concepts = [...referenced, concept];
            character.setConcepts(concepts);
            return story;
        });
    }
}
