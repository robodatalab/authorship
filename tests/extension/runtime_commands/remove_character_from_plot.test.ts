import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as RemoveCharacterFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_character_from_plot";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "RemoveCharacterFromPlotCommand — has a plot stop following a character",
    () => {
        Vitest.it(
            "stops following the one it was asked to, keeping the others",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: plot title="The door" characters="v1, d1" id="p1" -->

She finds the door.
`,
                );

                new RemoveCharacterFromPlot.RemoveCharacterFromPlotCommand(
                    "p1",
                    "v1",
                ).invoke(session);

                const plot = session.document.cellWithId(
                    "p1",
                ) as PlotCell.PlotCell;
                Vitest.expect(plot.characterIds).toEqual(["d1"]);
            },
        );

        Vitest.it(
            "stops following none when the plot does not follow the character",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: plot title="The door" characters="v1, d1" id="p1" -->

She finds the door.
`,
                );

                new RemoveCharacterFromPlot.RemoveCharacterFromPlotCommand(
                    "p1",
                    "x9",
                ).invoke(session);

                const plot = session.document.cellWithId(
                    "p1",
                ) as PlotCell.PlotCell;
                Vitest.expect(plot.characterIds).toEqual(["v1", "d1"]);
            },
        );
    },
);
