import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

@CommandSerialization.registerCommand
export class RemoveConceptFromCharacterCommand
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
            const referenced = character.concepts(story);
            const conceptsKept = referenced.filter(
                (concept) => concept.uniqueId !== this.conceptCellId,
            );
            character.setConcepts(conceptsKept);
            return story;
        });
    }
}
