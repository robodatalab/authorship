import * as Vitest from "vitest";

import * as RedescribePlot from "../../../extension/vscode_runtime/runtime_commands/redescribe_plot";
import * as ChangePlotEvent from "../../../extension/vscode_runtime/runtime_commands/change_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as OpenStory from "./open_story";

const THE_STORY = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
</ol>
`;

Vitest.describe("RedescribePlotCommand — gives a plot a new overview", () => {
    Vitest.it("keeps its events, and what was said of them since", () => {
        const session = OpenStory.openStory(THE_STORY);
        ChangePlotEvent.ChangePlotEventCommand.deserialize({
            annotationCellId: "p1",
            nodeId: "e1",
            field: "timestamp",
            said: "2.1",
        }).invoke(session);

        RedescribePlot.RedescribePlotCommand.deserialize({
            annotationCellId: "p1",
            overview: "She finds a door.",
        }).invoke(session);

        Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
            overview: "She finds a door.",
            nodes: [
                new PlotCell.PlotNode(
                    "e1",
                    new StoryWordRange.StoryWordRange("c1", 8, 17),
                    "2.1",
                    "h1",
                    [],
                    "She finds the door.",
                ),
            ],
        });
    });
});
