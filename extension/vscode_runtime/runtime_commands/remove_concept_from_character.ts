import type * as AuthorFileSession from "../author_file_session";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class RemoveConceptFromCharacterCommand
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
            const referenced = character.concepts(story);
            const conceptsKept = referenced.filter(
                (concept) => concept.uniqueId !== this.conceptCellId,
            );
            character.setConcepts(conceptsKept);
            return story;
        });
    }
}
