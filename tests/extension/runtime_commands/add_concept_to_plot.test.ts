import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as AddConceptToPlot from "../../../extension/vscode_runtime/runtime_commands/add_concept_to_plot";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`;

function conceptsOfThePlot(
    session: AuthorFileSession.AuthorFileSession,
): string[] {
    const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
    const concepts = plot.concepts(session.document);
    const titles = concepts.map((concept) => concept.title);
    return titles;
}

Vitest.describe(
    "AddConceptToPlotCommand — makes a plot reference a salient concept",
    () => {
        Vitest.it(
            "references the concept it was asked to, after the ones the plot references",
            () => {
                const session = OpenStory.openStory(THE_STORY);

                AddConceptToPlot.AddConceptToPlotCommand.deserialize({
                    annotationCellId: "p1",
                    conceptCellId: "k2",
                }).invoke(session);

                Vitest.expect(conceptsOfThePlot(session)).toEqual([
                    "Motherhood",
                    "The promise",
                ]);
            },
        );

        Vitest.it("references a concept only once", () => {
            const session = OpenStory.openStory(THE_STORY);

            AddConceptToPlot.AddConceptToPlotCommand.deserialize({
                annotationCellId: "p1",
                conceptCellId: "k1",
            }).invoke(session);

            Vitest.expect(conceptsOfThePlot(session)).toEqual(["Motherhood"]);
        });

        Vitest.it("references nothing that is not a salient concept", () => {
            const session = OpenStory.openStory(THE_STORY);

            AddConceptToPlot.AddConceptToPlotCommand.deserialize({
                annotationCellId: "p1",
                conceptCellId: "p1",
            }).invoke(session);

            Vitest.expect(conceptsOfThePlot(session)).toEqual(["Motherhood"]);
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
                    vscode.Uri.file(OpenStory.STORY_FILE),
                    THE_STORY,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                    session,
                    edited as never,
                );
                session.subscribeToDiffs(undoTracker);
                AddConceptToPlot.AddConceptToPlotCommand.deserialize({
                    annotationCellId: "p1",
                    conceptCellId: "k2",
                }).invoke(session);

                edits[0].undo();
                const conceptsUndone = conceptsOfThePlot(session);
                edits[0].redo();
                const conceptsRedone = conceptsOfThePlot(session);

                Vitest.expect(conceptsUndone).toEqual(["Motherhood"]);
                Vitest.expect(conceptsRedone).toEqual([
                    "Motherhood",
                    "The promise",
                ]);
            },
        );
    },
);
