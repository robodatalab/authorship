import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as AddEdgeToPlot from "../../../extension/vscode_runtime/runtime_commands/add_edge_to_plot";
import * as AddEventToPlot from "../../../extension/vscode_runtime/runtime_commands/add_event_to_plot";
import * as AssignStoryTextToPlot from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_plot";
import * as RemoveEdgeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_edge_from_plot";
import * as RemoveNodeFromPlot from "../../../extension/vscode_runtime/runtime_commands/remove_node_from_plot";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe("the commands that change a plot's events and edges", () => {
    Vitest.it(
        "keep the concepts and the characters the plot references when adding an edge",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddEdgeToPlot.AddEdgeToPlotCommand("p1", "e2", "e1").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );

    Vitest.it(
        "keep the concepts and the characters the plot references when adding an event",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddEventToPlot.AddEventToPlotCommand("p1", "e3").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );

    Vitest.it(
        "keep the concepts and the characters the plot references when telling an event with the words selected",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AssignStoryTextToPlot.AssignStoryTextToPlotCommand(
                "p1",
                "c1",
                8,
                17,
            ).invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );

    Vitest.it(
        "keep the concepts and the characters the plot references when removing an edge",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new RemoveEdgeFromPlot.RemoveEdgeFromPlotCommand("p1", "x1").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );

    Vitest.it(
        "keep the concepts and the characters the plot references when removing an event",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

<!-- cell: character id="v1" title="Varn" -->

<!-- cell: plot title="The door" concepts="k1" characters="v1" edges="x1:e1>e2" id="p1" -->

<ol title="She finds the door.">
<li id="e1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new RemoveNodeFromPlot.RemoveNodeFromPlotCommand("p1", "e2").invoke(
                session,
            );

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            Vitest.expect([plot.conceptIds, plot.characterIds]).toEqual([
                ["k1"],
                ["v1"],
            ]);
        },
    );
});
