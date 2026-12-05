import * as Vitest from "vitest";

import * as ChangePlotEvent from "../../../extension/vscode_runtime/runtime_commands/change_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as OpenStory from "./open_story";

const THE_STORY = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`;

Vitest.describe(
    "ChangePlotEventCommand — says one thing of one event of a plot",
    () => {
        Vitest.it.each([
            [
                "summary",
                "She finds the red door.",
                new PlotCell.PlotNode(
                    "e1",
                    new StoryWordRange.StoryWordRange("c1", 8, 17),
                    "1.1",
                    "h1",
                    [],
                    "She finds the red door.",
                ),
            ],
            [
                "timestamp",
                "2.1",
                new PlotCell.PlotNode(
                    "e1",
                    new StoryWordRange.StoryWordRange("c1", 8, 17),
                    "2.1",
                    "h1",
                    [],
                    "She finds the door.",
                ),
            ],
            [
                "place",
                "h2",
                new PlotCell.PlotNode(
                    "e1",
                    new StoryWordRange.StoryWordRange("c1", 8, 17),
                    "1.1",
                    "h2",
                    [],
                    "She finds the door.",
                ),
            ],
        ])("says its %s, and nothing else", (field, said, eventChanged) => {
            const session = OpenStory.openStory(THE_STORY);

            ChangePlotEvent.ChangePlotEventCommand.deserialize({
                annotationCellId: "p1",
                nodeId: "e1",
                field,
                said,
            }).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    eventChanged,
                    new PlotCell.PlotNode(
                        "e2",
                        null,
                        "1.2",
                        "h1",
                        [],
                        "She opens the door.",
                    ),
                ],
            });
        });

        Vitest.it.each([
            ["no place at all", ""],
            ["a cell that is not a place", "v1"],
            ["an id no cell has", "h9"],
        ])(
            "takes the event out of its place when the place said is %s",
            (_, said) => {
                const session = OpenStory.openStory(THE_STORY);

                ChangePlotEvent.ChangePlotEventCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "e1",
                    field: "place",
                    said,
                }).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "e1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                            "1.1",
                            "",
                            [],
                            "She finds the door.",
                        ),
                        new PlotCell.PlotNode(
                            "e2",
                            null,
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
            "keeps what was said of the event before, which the page may not have drawn yet",
            () => {
                const session = OpenStory.openStory(THE_STORY);

                ChangePlotEvent.ChangePlotEventCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "e2",
                    field: "summary",
                    said: "She opens it.",
                }).invoke(session);
                ChangePlotEvent.ChangePlotEventCommand.deserialize({
                    annotationCellId: "p1",
                    nodeId: "e2",
                    field: "timestamp",
                    said: "1.3",
                }).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "e1",
                            new StoryWordRange.StoryWordRange("c1", 8, 17),
                            "1.1",
                            "h1",
                            [],
                            "She finds the door.",
                        ),
                        new PlotCell.PlotNode(
                            "e2",
                            null,
                            "1.3",
                            "h1",
                            [],
                            "She opens it.",
                        ),
                    ],
                });
            },
        );

        Vitest.it.each([
            ["the plot has no such event", "e9", "summary"],
            ["nothing of the kind can be said of an event", "e1", "colour"],
        ])("changes nothing when %s", (_, nodeId, field) => {
            const session = OpenStory.openStory(THE_STORY);
            const plotBefore = session.document.cellWithId("p1");

            ChangePlotEvent.ChangePlotEventCommand.deserialize({
                annotationCellId: "p1",
                nodeId,
                field,
                said: "red",
            }).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });
    },
);
