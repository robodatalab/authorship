import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as AddEdgeToPlot from "../../../extension/vscode_runtime/runtime_commands/add_edge_to_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "AddEdgeToPlotCommand — connects two nodes of a plot's trajectory",
    () => {
        Vitest.it(
            "adds a line from the node it starts at to the node it reaches",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" id="p1" -->

She finds the door.
`,
                );
                vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
                    "3f1c0e2a-0000-4000-8000-000000000001",
                );

                new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "n2", "n1").invoke(
                    session,
                );

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    edges: [
                        new PlotCell.PlotEdge(
                            "3f1c0e2a-0000-4000-8000-000000000001",
                            "n2",
                            "n1",
                        ),
                    ],
                });
            },
        );

        Vitest.it("adds nothing when the nodes are connected already", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" edges="e1:n1>n2" id="p1" -->

She finds the door.
`,
            );

            new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "n1", "n2").invoke(
                session,
            );

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                edges: [new PlotCell.PlotEdge("e1", "n1", "n2")],
            });
        });

        Vitest.it(
            "adds nothing when the line would reach a node the plot no longer holds",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" id="p1" -->

She finds the door.
`,
                );

                new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "n1", "n3").invoke(
                    session,
                );

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    edges: [],
                });
            },
        );

        Vitest.it(
            "adds nothing when the line would reach the node it starts at",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" id="p1" -->

She finds the door.
`,
                );

                new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "n1", "n1").invoke(
                    session,
                );

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    edges: [],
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

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "n2", "n1").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const concepts = plot.concepts(session.document);
            const motherhood = session.document.cellWithId("k1");
            Vitest.expect(concepts).toEqual([motherhood]);
        });
    },
);
