import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as AssignStoryTextToPlotEvent from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "AssignStoryTextToPlotEventCommand — makes the selected words the story text of one event",
    () => {
        Vitest.it(
            "gives an event the story does not tell yet every word the selection touches",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1" words="c1:0-3">She opens the door.</li>
</ol>
`,
                );

                new AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand(
                    "p1",
                    "e1",
                    "c1",
                    5,
                    13,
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
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1" words="c1:0-3">She opens the door.</li>
</ol>
`,
                );

                new AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand(
                    "p1",
                    "e2",
                    "c1",
                    8,
                    17,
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

        Vitest.it("changes nothing when the selection touches no word", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1" words="c1:0-3">She opens the door.</li>
</ol>
`,
            );
            const plotBefore = session.document.cellWithId("p1");

            new AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand(
                "p1",
                "e1",
                "c1",
                3,
                4,
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });

        Vitest.it("changes nothing when the plot has no such event", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1" words="c1:0-3">She opens the door.</li>
</ol>
`,
            );
            const plotBefore = session.document.cellWithId("p1");

            new AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand(
                "p1",
                "e9",
                "c1",
                5,
                13,
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });
    },
);
