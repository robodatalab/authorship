import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as RemoveConceptFromCharacter from "../../../extension/vscode_runtime/runtime_commands/remove_concept_from_character";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import type * as CharacterCell from "authordoc/storydoc/cells/character_cell";

Vitest.describe(
    "RemoveConceptFromCharacterCommand — has a character stop supporting a salient concept",
    () => {
        Vitest.it(
            "stops supporting the one it was asked to, keeping the others",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1, k2" -->

A captain.
`,
                );

                new RemoveConceptFromCharacter.RemoveConceptFromCharacterCommand(
                    "v1",
                    "k1",
                ).invoke(session);

                const character = session.document.cellWithId(
                    "v1",
                ) as CharacterCell.CharacterCell;
                Vitest.expect(character.conceptIds).toEqual(["k2"]);
            },
        );

        Vitest.it(
            "stops supporting none when the character does not support the concept",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1, k2" -->

A captain.
`,
                );

                new RemoveConceptFromCharacter.RemoveConceptFromCharacterCommand(
                    "v1",
                    "x9",
                ).invoke(session);

                const character = session.document.cellWithId(
                    "v1",
                ) as CharacterCell.CharacterCell;
                Vitest.expect(character.conceptIds).toEqual(["k1", "k2"]);
            },
        );
    },
);
