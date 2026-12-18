import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as MoveNodeInPlot from "../../../extension/vscode_runtime/runtime_commands/move_node_in_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "MoveNodeInPlotCommand — moves a node to another place on a plot's trajectory list",
    () => {
        Vitest.it.each([
            {
                moving: "a node onto the one below it",
                nodeId: "n1",
                inPlaceOfNodeId: "n2",
                nodesAfter: [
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
            },
            {
                moving: "a node onto the one above it",
                nodeId: "n2",
                inPlaceOfNodeId: "n1",
                nodesAfter: [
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
            },
            {
                moving: "the first node onto the last",
                nodeId: "n1",
                inPlaceOfNodeId: "n3",
                nodesAfter: [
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
            },
            {
                moving: "the last node onto the first",
                nodeId: "n3",
                inPlaceOfNodeId: "n1",
                nodesAfter: [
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
            },
            {
                moving: "a node onto itself",
                nodeId: "n2",
                inPlaceOfNodeId: "n2",
                nodesAfter: [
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
            },
            {
                moving: "a node the plot no longer holds",
                nodeId: "n4",
                inPlaceOfNodeId: "n1",
                nodesAfter: [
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
            },
            {
                moving: "a node onto one the plot no longer holds",
                nodeId: "n1",
                inPlaceOfNodeId: "n4",
                nodesAfter: [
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
            },
        ])(
            "orders the nodes when moving $moving",
            ({ nodeId, inPlaceOfNodeId, nodesAfter }) => {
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
                    nodeId,
                    inPlaceOfNodeId,
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: nodesAfter,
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
