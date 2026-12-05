import * as Vitest from "vitest";

import * as AddEdgeToPlot from "../../../extension/vscode_runtime/runtime_commands/add_edge_to_plot";
import * as AddEventToPlot from "../../../extension/vscode_runtime/runtime_commands/add_event_to_plot";
import * as AssignStoryTextToPlot from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_plot";
import * as RemoveEdgeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_edge_from_plot";
import * as RemoveNodeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_node_from_plot";
import type * as RuntimeCommand from "../../../extension/vscode_runtime/runtime_commands/runtime_command";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`;

Vitest.describe("the commands that change a plot's events and edges", () => {
    Vitest.it.each([
        [
            "adding an edge",
            AddEdgeToPlot.AddEdgeToPlotCommand.deserialize({
                annotationCellId: "p1",
                fromNodeId: "e2",
                toNodeId: "e1",
            }),
        ],
        [
            "adding an event",
            AddEventToPlot.AddEventToPlotCommand.deserialize({
                annotationCellId: "p1",
                nodeId: "e3",
            }),
        ],
        [
            "telling an event with the words selected",
            AssignStoryTextToPlot.AssignStoryTextToPlotCommand.deserialize({
                annotationCellId: "p1",
                cellId: "c1",
                startCharacterOffsetInCell: 8,
                endCharacterOffsetInCell: 17,
            }),
        ],
        [
            "removing an edge",
            RemoveEdgeFromPlot.RemoveEdgeFromPlotCommand.deserialize({
                annotationCellId: "p1",
                edgeId: "x1",
            }),
        ],
        [
            "removing an event",
            RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize({
                annotationCellId: "p1",
                nodeId: "e2",
            }),
        ],
    ] as [string, RuntimeCommand.RuntimeCommand][])(
        "keep the concepts and the characters the plot references when %s",
        (_, command) => {
            const session = OpenStory.openStory(THE_STORY);

            void command.invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );
});
