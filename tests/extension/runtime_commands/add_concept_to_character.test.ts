import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AddConceptToCharacter from "../../../extension/vscode_runtime/runtime_commands/add_concept_to_character";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import type * as CharacterCell from "authordoc/storydoc/cells/character_cell";

Vitest.describe(
    "AddConceptToCharacterCommand — has a character support a salient concept",
    () => {
        Vitest.it("supports the concept after the ones it supports", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

A captain.
`,
            );

            new AddConceptToCharacter.AddConceptToCharacterCommand(
                "v1",
                "k2",
            ).invoke(session);

            const character = session.document.cellWithId(
                "v1",
            ) as CharacterCell.CharacterCell;
            Vitest.expect(character.conceptIds).toEqual(["k1", "k2"]);
        });

        Vitest.it("supports the concept only once", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

A captain.
`,
            );

            new AddConceptToCharacter.AddConceptToCharacterCommand(
                "v1",
                "k1",
            ).invoke(session);

            const character = session.document.cellWithId(
                "v1",
            ) as CharacterCell.CharacterCell;
            Vitest.expect(character.conceptIds).toEqual(["k1"]);
        });

        Vitest.it(
            "supports the concept never a cell that is not a concept",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

A captain.
`,
                );

                new AddConceptToCharacter.AddConceptToCharacterCommand(
                    "v1",
                    "v1",
                ).invoke(session);

                const character = session.document.cellWithId(
                    "v1",
                ) as CharacterCell.CharacterCell;
                Vitest.expect(character.conceptIds).toEqual(["k1"]);
            },
        );

        Vitest.it(
            "supports the concept never a cell the story does not have",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

A captain.
`,
                );

                new AddConceptToCharacter.AddConceptToCharacterCommand(
                    "v1",
                    "x9",
                ).invoke(session);

                const character = session.document.cellWithId(
                    "v1",
                ) as CharacterCell.CharacterCell;
                Vitest.expect(character.conceptIds).toEqual(["k1"]);
            },
        );
    },
);
