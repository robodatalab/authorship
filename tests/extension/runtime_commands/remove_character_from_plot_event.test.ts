import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as VscodeUndoTracker from "../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as RemoveCharacterFromPlotEvent from "../../../extension/vscode_runtime/runtime_commands/remove_character_from_plot_event";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";

Vitest.describe(
    "RemoveCharacterFromPlotEventCommand — takes a character out of one event of a plot",
    () => {
        Vitest.it("takes out the one it was asked to, keeping the others", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1, d1">She finds the door.</li>
</ol>
`,
            );

            new RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand("p1", "e1", "v1").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["d1"]);
        });

        Vitest.it("takes out none when the event does not have the character", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1, d1">She finds the door.</li>
</ol>
`,
            );

            new RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand("p1", "e1", "x9").invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const event = plot.getNodeById("e1");
            Vitest.expect(event.characterIds).toEqual(["v1", "d1"]);
        });

        Vitest.it(
            "puts the character back when undone, and takes it out when redone",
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

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1, d1">She finds the door.</li>
</ol>
`,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                new RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand("p1", "e1", "v1").invoke(session);

                edits[0].undo();
                const plotUndone = session.document.cellWithId("p1") as PlotCell.PlotCell;
                edits[0].redo();
                const plotRedone = session.document.cellWithId("p1") as PlotCell.PlotCell;

                const eventUndone = plotUndone.getNodeById("e1");
                const eventRedone = plotRedone.getNodeById("e1");
                Vitest.expect(eventUndone.characterIds).toEqual(["v1", "d1"]);
                Vitest.expect(eventRedone.characterIds).toEqual(["d1"]);
            },
        );
    },
);
