import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as ChangePlotEvent from "../../../extension/vscode_runtime/runtime_commands/change_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "ChangePlotEventCommand — says one thing of one event of a plot",
    () => {
        Vitest.it("says its summary, and nothing else", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
            );

            new ChangePlotEvent.ChangePlotEventCommand(
                "p1",
                "e1",
                "She finds the red door.",
                "summary",
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    new PlotCell.PlotNode(
                        "e1",
                        new StoryWordRange.StoryWordRange("c1", 8, 17),
                        "1.1",
                        "h1",
                        [],
                        "She finds the red door.",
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
        });

        Vitest.it("says its timestamp, and nothing else", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
            );

            new ChangePlotEvent.ChangePlotEventCommand(
                "p1",
                "e1",
                "2.1",
                "timestamp",
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    new PlotCell.PlotNode(
                        "e1",
                        new StoryWordRange.StoryWordRange("c1", 8, 17),
                        "2.1",
                        "h1",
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
        });

        Vitest.it("says its place, and nothing else", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
            );

            new ChangePlotEvent.ChangePlotEventCommand(
                "p1",
                "e1",
                "h2",
                "place",
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    new PlotCell.PlotNode(
                        "e1",
                        new StoryWordRange.StoryWordRange("c1", 8, 17),
                        "1.1",
                        "h2",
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
        });

        Vitest.it(
            "takes the event out of its place when the place said is no place at all",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
                );

                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e1",
                    "",
                    "place",
                ).invoke(session);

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
            "takes the event out of its place when the place said is a cell that is not a place",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
                );

                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e1",
                    "v1",
                    "place",
                ).invoke(session);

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
            "takes the event out of its place when the place said is an id no cell has",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
                );

                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e1",
                    "h9",
                    "place",
                ).invoke(session);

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
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
                );

                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e2",
                    "She opens it.",
                    "summary",
                ).invoke(session);
                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e2",
                    "1.3",
                    "timestamp",
                ).invoke(session);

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

        Vitest.it("changes nothing when the plot has no such event", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
            );
            const plotBefore = session.document.cellWithId("p1");

            new ChangePlotEvent.ChangePlotEventCommand(
                "p1",
                "e9",
                "red",
                "summary",
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });

        Vitest.it(
            "changes nothing when nothing of the kind can be said of an event",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: place id="h2" title="The stairs" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" timestamp="1.1" place="h1" words="c1:8-17">She finds the door.</li>
<li id="e2" timestamp="1.2" place="h1">She opens the door.</li>
</ol>
`,
                );
                const plotBefore = session.document.cellWithId("p1");

                new ChangePlotEvent.ChangePlotEventCommand(
                    "p1",
                    "e1",
                    "red",
                    "colour",
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toEqual(
                    plotBefore,
                );
            },
        );
    },
);
