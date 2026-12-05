import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as RemoveNodeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_node_from_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as OpenStory from "./open_story";

Vitest.describe(
    "RemoveNodeFromPlotCommand — takes a node out of a plot's trajectory",
    () => {
        Vitest.it(
            "removes the node it was asked to, and the lines that reach it",
            () => {
                const session = OpenStory.openStory(`
<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" edges="e1:n1>n2, e2:n3>n1" id="p1" -->

She finds the door.
`);

                RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "n2",
                }).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                    edges: [new PlotCell.PlotEdge("e2", "n3", "n1")],
                });
            },
        );

        Vitest.it(
            "keeps a node holding the same words as the one it removes",
            () => {
                const session = OpenStory.openStory(`
<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:8-17" id="p1" -->

She finds the door.
`);

                RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "n2",
                }).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                    ],
                });
            },
        );

        Vitest.it("brings the node back when its removal is undone", () => {
            const edits: { undo(): void }[] = [];
            const edited = new vscode.EventEmitter<{ undo(): void }>();
            edited.event((edit) => edits.push(edit));
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file(OpenStory.STORY_FILE),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" id="p1" -->

She finds the door.
`,
            );
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize({
                annotationCellId: "p1",
                nodeId: "n2",
            }).invoke(session);

            edits[0].undo();

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    new PlotCell.PlotNode(
                        "n1",
                        new StoryWordRange.StoryWordRange("c1", 8, 17),
                    ),
                    new PlotCell.PlotNode(
                        "n2",
                        new StoryWordRange.StoryWordRange("c1", 27, 36),
                    ),
                ],
            });
        });

        Vitest.it("keeps the concepts the plot references", () => {
            const session = OpenStory.openStory(`
<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" concepts="k1" id="p1" -->

She finds the door.
`);

            RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize({
                annotationCellId: "p1",
                nodeId: "n2",
            }).invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const concepts = plot.concepts(session.document);
            const motherhood = session.document.cellWithId("k1");
            Vitest.expect(concepts).toEqual([motherhood]);
        });
    },
);
