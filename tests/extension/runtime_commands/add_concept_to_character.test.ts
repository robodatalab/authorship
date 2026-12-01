import * as Vitest from "vitest";

import * as AddConceptToCharacter from "../../../extension/vscode_runtime/runtime_commands/add_concept_to_character";
import type * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import type * as CharacterCell from "authordoc/cells/character_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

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
    "AddConceptToCharacterCommand — has a character support a salient concept",
    () => {
        Vitest.it.each([
            ["after the ones it supports", "k2", ["Motherhood", "The promise"]],
            ["only once", "k1", ["Motherhood"]],
            ["never a cell that is not a concept", "v1", ["Motherhood"]],
            ["never a cell the story does not have", "x9", ["Motherhood"]],
        ])("supports the concept %s", (_, conceptCellId, expected) => {
            const session = OpenStory.openStory(THE_STORY);

            AddConceptToCharacter.AddConceptToCharacterCommand.deserialize({
                characterCellId: "v1",
                conceptCellId,
            }).invoke(session);

            Vitest.expect(conceptsOfTheCharacter(session)).toEqual(expected);
        });
    },
);
