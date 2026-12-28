import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as VscodeUndoTracker from "../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as AddConceptToPlot from "../../../extension/vscode_runtime/runtime_commands/add_concept_to_plot";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "AddConceptToPlotCommand — makes a plot reference a salient concept",
    () => {
        Vitest.it(
            "references the concept it was asked to, after the ones the plot references",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
                );

                new AddConceptToPlot.AddConceptToPlotCommand("p1", "k2").invoke(session);

                const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
                Vitest.expect(plot.conceptIds).toEqual(["k1", "k2"]);
            },
        );

        Vitest.it("references a concept only once", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new AddConceptToPlot.AddConceptToPlotCommand("p1", "k1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect(plot.conceptIds).toEqual(["k1"]);
        });

        Vitest.it("references nothing that is not a salient concept", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new AddConceptToPlot.AddConceptToPlotCommand("p1", "p1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect(plot.conceptIds).toEqual(["k1"]);
        });

        Vitest.it(
            "takes the reference back when undone, and makes it again when redone",
            () => {
                const edits: { undo(): void; redo(): void }[] = [];
                const edited = new vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                edited.event((edit) => edits.push(edit));
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                new AddConceptToPlot.AddConceptToPlotCommand("p1", "k2").invoke(session);

                edits[0].undo();
                const plotUndone = session.document.cellWithId("p1") as PlotCell.PlotCell;
                edits[0].redo();
                const plotRedone = session.document.cellWithId("p1") as PlotCell.PlotCell;

                Vitest.expect(plotUndone.conceptIds).toEqual(["k1"]);
                Vitest.expect(plotRedone.conceptIds).toEqual(["k1", "k2"]);
            },
        );
    },
);
