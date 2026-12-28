import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as RemoveEdgeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_edge_from_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "RemoveEdgeFromPlotCommand — disconnects two nodes of a plot's trajectory",
    () => {
        Vitest.it(
            "removes the line it was asked to and keeps the others",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" edges="e1:n1>n2, e2:n3>n1" id="p1" -->

She finds the door.
`,
                );

                new RemoveEdgeFromPlot.RemoveEdgeFromPlotCommand(
                    "p1",
                    "e1",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    edges: [new PlotCell.PlotEdge("e2", "n3", "n1")],
                });
            },
        );

        Vitest.it("keeps the concepts the plot references", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" edges="e1:n1>n2" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new RemoveEdgeFromPlot.RemoveEdgeFromPlotCommand("p1", "e1").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const concepts = plot.concepts(session.document);
            const motherhood = session.document.cellWithId("k1");
            Vitest.expect(concepts).toEqual([motherhood]);
        });
    },
);
