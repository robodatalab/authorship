import * as Vitest from "vitest";

import * as AssignStoryTextToPlotEvent from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as OpenStory from "./open_story";

const THE_STORY = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1" words="c1:0-3">She opens the door.</li>
</ol>
`;

Vitest.describe(
    "AssignStoryTextToPlotEventCommand — makes the selected words the story text of one event",
    () => {
        Vitest.it(
            "gives an event the story does not tell yet every word the selection touches",
            () => {
                const session = OpenStory.openStory(THE_STORY);

                AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand.deserialize(
                    {
                        annotationCellId: "p1",
                        nodeId: "e1",
                        cellId: "c1",
                        startCharacterOffsetInCell: 5,
                        endCharacterOffsetInCell: 13,
                    },
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "e1",
                            new StoryWordRange.StoryWordRange("c1", 4, 17),
                            "1.1",
                            "h1",
                            [],
                            "She finds the door.",
                        ),
                        new PlotCell.PlotNode(
                            "e2",
                            new StoryWordRange.StoryWordRange("c1", 0, 3),
                            "1.2",
                            "h1",
                            [],
                            "She opens the door.",
                        ),
                    ],
                });
            },
        );

        Vitest.it(
            "puts the words selected in place of the ones that told the event",
            () => {
                const session = OpenStory.openStory(THE_STORY);

                AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand.deserialize(
                    {
                        annotationCellId: "p1",
                        nodeId: "e2",
                        cellId: "c1",
                        startCharacterOffsetInCell: 8,
                        endCharacterOffsetInCell: 17,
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
                            "She finds the door.",
                        ),
                        new PlotCell.PlotNode(
                            "e2",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                            "1.2",
                            "h1",
                            [],
                            "She opens the door.",
                        ),
                    ],
                });
            },
        );

        Vitest.it.each([
            ["the selection touches no word", "e1", 3, 4],
            ["the plot has no such event", "e9", 5, 13],
        ])("changes nothing when %s", (_, nodeId, start, end) => {
            const session = OpenStory.openStory(THE_STORY);
            const plotBefore = session.document.cellWithId("p1");

            AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand.deserialize(
                {
                    annotationCellId: "p1",
                    nodeId,
                    cellId: "c1",
                    startCharacterOffsetInCell: start,
                    endCharacterOffsetInCell: end,
                },
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });
    },
);
