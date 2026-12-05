import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as RemoveCharacterFromPlotEvent from "../../../extension/vscode_runtime/runtime_commands/remove_character_from_plot_event";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as OpenStory from "./open_story";

const THE_STORY = `<!-- cell: character id="v1" title="Varn" -->

A captain.

<!-- cell: character id="d1" title="Lia" -->

Her daughter.

<!-- cell: plot title="The door" id="p1" -->

<ol title="She finds the door.">
<li id="e1" characters="v1, d1">She finds the door.</li>
</ol>
`;

function charactersOfTheEvent(
    session: AuthorFileSession.AuthorFileSession,
): string[] {
    const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
    const event = plot.getNodeById("e1");
    const characters = event.characters(session.document);
    const names = characters.map((character) => character.title);
    return names;
}

Vitest.describe(
    "RemoveCharacterFromPlotEventCommand — takes a character out of one event of a plot",
    () => {
        Vitest.it.each([
            ["the one it was asked to, keeping the others", "v1", ["Lia"]],
            [
                "none when the event does not have the character",
                "x9",
                ["Varn", "Lia"],
            ],
        ])("takes out %s", (_, characterCellId, expected) => {
            const session = OpenStory.openStory(THE_STORY);

            RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand.deserialize(
                {
                    annotationCellId: "p1",
                    nodeId: "e1",
                    characterCellId,
                },
            ).invoke(session);

            Vitest.expect(charactersOfTheEvent(session)).toEqual(expected);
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
                    vscode.Uri.file(OpenStory.STORY_FILE),
                    THE_STORY,
                );
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                    session,
                    edited as never,
                );
                session.subscribeToDiffs(undoTracker);
                RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand.deserialize(
                    {
                        annotationCellId: "p1",
                        nodeId: "e1",
                        characterCellId: "v1",
                    },
                ).invoke(session);

                edits[0].undo();
                const charactersUndone = charactersOfTheEvent(session);
                edits[0].redo();
                const charactersRedone = charactersOfTheEvent(session);

                Vitest.expect(charactersUndone).toEqual(["Varn", "Lia"]);
                Vitest.expect(charactersRedone).toEqual(["Lia"]);
            },
        );
    },
);
