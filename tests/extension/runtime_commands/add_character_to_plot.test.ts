import * as Vitest from "vitest";

import * as AddCharacterToPlot from "../../../extension/vscode_runtime/runtime_commands/add_character_to_plot";
import type * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import type * as PlotCell from "authordoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" characters="v1" id="p1" -->

She finds the door.
`;

function charactersOfThePlot(
    session: AuthorFileEditorSession.AuthorFileEditorSession,
): string[] {
    const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
    const characters = plot.characters(session.document);
    const names = characters.map((character) => character.title);
    return names;
}

Vitest.describe(
    "AddCharacterToPlotCommand — has a plot follow a character",
    () => {
        Vitest.it.each([
            ["after the ones the plot follows", "d1", ["Varn", "Lia"]],
            ["only once", "v1", ["Varn"]],
            ["never a cell that is not a character", "h1", ["Varn"]],
            ["never a cell the story does not have", "x9", ["Varn"]],
        ])("follows the character %s", (_, characterCellId, expected) => {
            const session = OpenStory.openStory(THE_STORY);

            AddCharacterToPlot.AddCharacterToPlotCommand.deserialize({
                annotationCellId: "p1",
                characterCellId,
            }).invoke(session);

            Vitest.expect(charactersOfThePlot(session)).toEqual(expected);
        });
    },
);
