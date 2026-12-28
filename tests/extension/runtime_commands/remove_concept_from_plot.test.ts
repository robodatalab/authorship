import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as VscodeUndoTracker from "../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as RemoveConceptFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_concept_from_plot";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "RemoveConceptFromPlotCommand — makes a plot stop referencing a salient concept",
    () => {
        Vitest.it(
            "stops referencing the concept it was asked to, and keeps the others",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1, k2" id="p1" -->

She finds the door.
`,
                );

                new RemoveConceptFromPlot.RemoveConceptFromPlotCommand("p1", "k1").invoke(session);

                const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
                Vitest.expect(plot.conceptIds).toEqual(["k2"]);
            },
        );

        Vitest.it(
            "references the concept again when undone, and stops when redone",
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

<!-- cell: plot title="The door" concepts="k1, k2" id="p1" -->

She finds the door.
`,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                new RemoveConceptFromPlot.RemoveConceptFromPlotCommand("p1", "k1").invoke(session);

                edits[0].undo();
                const plotUndone = session.document.cellWithId("p1") as PlotCell.PlotCell;
                edits[0].redo();
                const plotRedone = session.document.cellWithId("p1") as PlotCell.PlotCell;

                Vitest.expect(plotUndone.conceptIds).toEqual(["k1", "k2"]);
                Vitest.expect(plotRedone.conceptIds).toEqual(["k2"]);
            },
        );
    },
);
