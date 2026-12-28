import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as RedescribePlot from "../../../extension/vscode_runtime/runtime_commands/redescribe_plot";
import * as ChangePlotEvent from "../../../extension/vscode_runtime/runtime_commands/change_plot_event";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe("RedescribePlotCommand — gives a plot a new overview", () => {
    Vitest.it("keeps its events, and what was said of them since", () => {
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
        new ChangePlotEvent.ChangePlotEventCommand(
            "p1",
            "e1",
            "2.1",
            "timestamp",
        ).invoke(session);

        new RedescribePlot.RedescribePlotCommand(
            "p1",
            "She finds a door.",
        ).invoke(session);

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
