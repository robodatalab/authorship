import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AddCharacterToPlot from "../../../extension/vscode_runtime/runtime_commands/add_character_to_plot";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "AddCharacterToPlotCommand — has a plot follow a character",
    () => {
        Vitest.it(
            "follows the character after the ones the plot follows",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" characters="v1" id="p1" -->

She finds the door.
`,
                );

                new AddCharacterToPlot.AddCharacterToPlotCommand(
                    "p1",
                    "d1",
                ).invoke(session);

                const plot = session.document.cellWithId(
                    "p1",
                ) as PlotCell.PlotCell;
                Vitest.expect(plot.characterIds).toEqual(["v1", "d1"]);
            },
        );

        Vitest.it("follows the character only once", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" characters="v1" id="p1" -->

She finds the door.
`,
            );

            new AddCharacterToPlot.AddCharacterToPlotCommand("p1", "v1").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect(plot.characterIds).toEqual(["v1"]);
        });

        Vitest.it(
            "follows the character never a cell that is not a character",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" characters="v1" id="p1" -->

She finds the door.
`,
                );

                new AddCharacterToPlot.AddCharacterToPlotCommand(
                    "p1",
                    "h1",
                ).invoke(session);

                const plot = session.document.cellWithId(
                    "p1",
                ) as PlotCell.PlotCell;
                Vitest.expect(plot.characterIds).toEqual(["v1"]);
            },
        );

        Vitest.it(
            "follows the character never a cell the story does not have",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" characters="v1" id="p1" -->

She finds the door.
`,
                );

                new AddCharacterToPlot.AddCharacterToPlotCommand(
                    "p1",
                    "x9",
                ).invoke(session);

                const plot = session.document.cellWithId(
                    "p1",
                ) as PlotCell.PlotCell;
                Vitest.expect(plot.characterIds).toEqual(["v1"]);
            },
        );
    },
);
