import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as RemoveConceptFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_concept_from_plot";
import type * as PlotCell from "authordoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: plot title="The door" concepts="k1, k2" id="p1" -->

She finds the door.
`;

function conceptsOfThePlot(
    session: AuthorFileEditorSession.AuthorFileEditorSession,
): string[] {
    const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
    const concepts = plot.concepts(session.document);
    const titles = concepts.map((concept) => concept.title);
    return titles;
}

Vitest.describe(
    "RemoveConceptFromPlotCommand — makes a plot stop referencing a salient concept",
    () => {
        Vitest.it(
            "stops referencing the concept it was asked to, and keeps the others",
            () => {
                const session = OpenStory.openStory(THE_STORY);

                RemoveConceptFromPlot.RemoveConceptFromPlotCommand.deserialize({
                    annotationCellId: "p1",
                    conceptCellId: "k1",
                }).invoke(session);

                Vitest.expect(conceptsOfThePlot(session)).toEqual([
                    "The promise",
                ]);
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
                const session =
                    AuthorFileEditorSession.openAuthorFileEditorSession(
                        vscode.Uri.file(OpenStory.STORY_FILE),
                        THE_STORY,
                        edited as never,
                    );
                RemoveConceptFromPlot.RemoveConceptFromPlotCommand.deserialize({
                    annotationCellId: "p1",
                    conceptCellId: "k1",
                }).invoke(session);

                edits[0].undo();
                const conceptsUndone = conceptsOfThePlot(session);
                edits[0].redo();
                const conceptsRedone = conceptsOfThePlot(session);

                Vitest.expect(conceptsUndone).toEqual([
                    "Motherhood",
                    "The promise",
                ]);
                Vitest.expect(conceptsRedone).toEqual(["The promise"]);
            },
        );
    },
);
