import * as Vitest from "vitest";

import * as RemoveConceptFromCharacter from "../../../extension/vscode_runtime/runtime_commands/remove_concept_from_character";
import type * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import type * as CharacterCell from "authordoc/cells/character_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1, k2" -->

A captain.
`;

function conceptsOfTheCharacter(
    session: AuthorFileEditorSession.AuthorFileEditorSession,
): string[] {
    const character = session.document.cellWithId(
        "v1",
    ) as CharacterCell.CharacterCell;
    const concepts = character.concepts(session.document);
    const titles = concepts.map((concept) => concept.title);
    return titles;
}

Vitest.describe(
    "RemoveConceptFromCharacterCommand — has a character stop supporting a salient concept",
    () => {
        Vitest.it.each([
            [
                "the one it was asked to, keeping the others",
                "k1",
                ["The promise"],
            ],
            [
                "none when the character does not support the concept",
                "x9",
                ["Motherhood", "The promise"],
            ],
        ])("stops supporting %s", (_, conceptCellId, expected) => {
            const session = OpenStory.openStory(THE_STORY);

            RemoveConceptFromCharacter.RemoveConceptFromCharacterCommand.deserialize(
                {
                    characterCellId: "v1",
                    conceptCellId,
                },
            ).invoke(session);

            Vitest.expect(conceptsOfTheCharacter(session)).toEqual(expected);
        });
    },
);
