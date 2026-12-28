import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as VscodeUndoTracker from "../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as AddCharacterToPlotEvent from "../../../extension/vscode_runtime/runtime_commands/add_character_to_plot_event";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "AddCharacterToPlotEventCommand — puts a character in one event of a plot",
    () => {
        Vitest.it("puts the character in after the ones the event has", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e1", "d1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["v1", "d1"]);
        });

        Vitest.it("puts the character in in an event that has none", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e2", "d1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e2");
            Vitest.expect(event.characterIds).toEqual(["d1"]);
        });

        Vitest.it("puts the character in only once", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e1", "v1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["v1"]);
        });

        Vitest.it("puts the character in never a cell that is not a character", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e1", "h1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["v1"]);
        });

        Vitest.it("puts the character in never a cell the story does not have", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e1", "x9").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["v1"]);
        });

        Vitest.it("changes nothing when the plot has no such event", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
            );
            const plotBefore = session.document.cellWithId("p1");

            new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e9", "d1").invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toEqual(
                plotBefore,
            );
        });

        Vitest.it(
            "takes the character back out when undone, and puts it in again when redone",
            () => {
                const edits: { undo(): void; redo(): void }[] = [];
                const edited = new vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                edited.event((edit) => edits.push(edit));
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: place id="h1" title="The hall" -->

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1">She finds the door.</li>
<li id="e2">She opens the door.</li>
</ol>
`,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                new AddCharacterToPlotEvent.AddCharacterToPlotEventCommand("p1", "e1", "d1").invoke(session);

                edits[0].undo();
                const plotUndone = session.document.cellWithId("p1") as PlotCell.PlotCell;
                edits[0].redo();
                const plotRedone = session.document.cellWithId("p1") as PlotCell.PlotCell;

                const eventUndone = plotUndone.getNodeById("e1");
                const eventRedone = plotRedone.getNodeById("e1");
                Vitest.expect(eventUndone.characterIds).toEqual(["v1"]);
                Vitest.expect(eventRedone.characterIds).toEqual(["v1", "d1"]);
            },
        );
    },
);
