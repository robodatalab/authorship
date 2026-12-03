import * as Vitest from "vitest";

import * as RemoveStoryTextFromPlotEvent from "../../../extension/vscode_runtime/runtime_commands/remove_story_text_from_plot_event";
import * as ChangePlotEvent from "../../../extension/vscode_runtime/runtime_commands/change_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
</ol>
`;

Vitest.describe(
    "RemoveStoryTextFromPlotEventCommand — leaves an event told by no story text",
    () => {
        Vitest.it(
            "takes the words away and keeps the event, and what was said of it",
            () => {
                const session = OpenStory.openStory(THE_STORY);
                ChangePlotEvent.ChangePlotEventCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "e1",
                    field: "summary",
                    said: "She finds it.",
                }).invoke(session);

                RemoveStoryTextFromPlotEvent.RemoveStoryTextFromPlotEventCommand.deserialize(
                    {
                        annotationCellId: "p1",
                        nodeId: "e1",
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "e1",
                            null,
                            "1.1",
                            "h1",
                            [],
                            "She finds it.",
                        ),
                    ],
                });
            },
        );

        Vitest.it("changes nothing when the plot has no such event", () => {
            const session = OpenStory.openStory(THE_STORY);
            const plotBefore = session.document.cellWithId("p1");

            RemoveStoryTextFromPlotEvent.RemoveStoryTextFromPlotEventCommand.deserialize(
                {
                    annotationCellId: "p1",
                    nodeId: "e9",
                },
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });
    },
);
