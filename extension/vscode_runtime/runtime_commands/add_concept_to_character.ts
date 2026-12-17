import type * as AuthorFileSession from "../author_file_session";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class AddConceptToCharacterCommand
    implements VscodeCommandExecutor.RuntimeCommand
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
