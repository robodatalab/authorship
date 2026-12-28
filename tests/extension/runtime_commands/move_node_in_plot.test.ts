import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as MoveNodeInPlot from "../../../extension/vscode_runtime/runtime_commands/move_node_in_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "MoveNodeInPlotCommand — moves a node to another place on a plot's trajectory list",
    () => {
        Vitest.it(
            "orders the nodes when moving a node onto the one below it",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n1",
                    "n2",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("c1", 27, 36),
                        ),
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "orders the nodes when moving a node onto the one above it",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n2",
                    "n1",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("c1", 27, 36),
                        ),
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "orders the nodes when moving the first node onto the last",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n1",
                    "n3",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("c1", 27, 36),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "orders the nodes when moving the last node onto the first",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n3",
                    "n1",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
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
            },
        );

        Vitest.it("orders the nodes when moving a node onto itself", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
            );

            new MoveNodeInPlot.MoveNodeInPlotCommand("p1", "n2", "n2").invoke(
                session,
            );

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
                    new PlotCell.PlotNode(
                        "n3",
                        new StoryWordRange.StoryWordRange("c1", 0, 3),
                    ),
                ],
            });
        });

        Vitest.it(
            "orders the nodes when moving a node the plot no longer holds",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n4",
                    "n1",
                ).invoke(session);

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
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "orders the nodes when moving a node onto one the plot no longer holds",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" id="p1" -->

She finds the door.
`,
                );

                new MoveNodeInPlot.MoveNodeInPlotCommand(
                    "p1",
                    "n1",
                    "n4",
                ).invoke(session);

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
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                        ),
                    ],
                });
            },
        );

        Vitest.it("keeps the lines between the nodes it moves", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: plot title="The door" nodes="n1:c1:8-17, n2:c1:27-36, n3:c1:0-3" edges="e1:n1>n2, e2:n3>n1" id="p1" -->

She finds the door.
`,
            );

            new MoveNodeInPlot.MoveNodeInPlotCommand("p1", "n1", "n3").invoke(
                session,
            );

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                edges: [
                    new PlotCell.PlotEdge("e1", "n1", "n2"),
                    new PlotCell.PlotEdge("e2", "n3", "n1"),
                ],
            });
        });
    },
);
