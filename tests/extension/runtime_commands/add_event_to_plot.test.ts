import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as AddEventToPlot from "../../../extension/vscode_runtime/runtime_commands/add_event_to_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "AddEventToPlotCommand — adds an event no story text tells yet",
    () => {
        Vitest.it(
            "adds it, with the id it is given, at the end of the trajectory",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
</ol>
`,
                );

                new AddEventToPlot.AddEventToPlotCommand("p1", "e2").invoke(
                    session,
                );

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
                        new PlotCell.PlotNode("e2", null),
                    ],
                });
            },
        );

        Vitest.it(
            "adds nothing when the plot has an event with that id already",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
</ol>
`,
                );
                const plotBefore = session.document.cellWithId("p1");

                new AddEventToPlot.AddEventToPlotCommand("p1", "e1").invoke(
                    session,
                );

                Vitest.expect(session.document.cellWithId("p1")).toEqual(
                    plotBefore,
                );
            },
        );

        Vitest.it("keeps the concepts the plot references", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new AddEventToPlot.AddEventToPlotCommand("p1", "e2").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const concepts = plot.concepts(session.document);
            const motherhood = session.document.cellWithId("k1");
            Vitest.expect(concepts).toEqual([motherhood]);
        });
    },
);
