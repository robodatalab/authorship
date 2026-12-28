import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as VscodeUndoTracker from "../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as ReviewTheSuggestion from "../../../extension/vscode_runtime/runtime_commands/review_the_suggestion";
import * as Vscode from "../vscode";

Vitest.describe(
    "ReviewTheSuggestionCommand — answers for the suggestion on one cell, and saves the story",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
        });
        Vitest.it("accepting patches the cell with the suggestion's diff, and drops the suggestion", async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`,
            );

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "accept").invoke(session);

            const saved = Storydoc.Document.deserialize(
                Vscode.files.get("/stories/story.author") ?? "",
            );
            const savedExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`);
            Vitest.expect(saved.cells).toEqual(savedExpected.cells);
        });

        Vitest.it("rejecting drops the suggestion, leaving the cell as it is", async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`,
            );

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "reject").invoke(session);

            const saved = Storydoc.Document.deserialize(
                Vscode.files.get("/stories/story.author") ?? "",
            );
            const savedExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`);
            Vitest.expect(saved.cells).toEqual(savedExpected.cells);
        });

        Vitest.it(
            "brings the suggestion back when accepting it is undone, and accepts it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
                const edited = new Vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                const editsRecorded: { undo(): void; redo(): void }[] = [];
                edited.event((edit) => editsRecorded.push(edit));
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                const command =
                    new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "accept");
                await command.invoke(session);

                editsRecorded[0].undo();
                const undone = session.document.cells;
                editsRecorded[0].redo();
                const redone = session.document.cells;

                const undoneExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                const redoneExpected = Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                Vitest.expect([undone, redone]).toEqual([
                    undoneExpected.cells,
                    redoneExpected.cells,
                ]);
            },
        );

        Vitest.it(
            "brings the suggestion back when rejecting it is undone, and rejects it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
                const edited = new Vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                const editsRecorded: { undo(): void; redo(): void }[] = [];
                edited.event((edit) => editsRecorded.push(edit));
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                const command =
                    new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "reject");
                await command.invoke(session);

                editsRecorded[0].undo();
                const undone = session.document.cells;
                editsRecorded[0].redo();
                const redone = session.document.cells;

                const undoneExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                const redoneExpected = Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                Vitest.expect([undone, redone]).toEqual([
                    undoneExpected.cells,
                    redoneExpected.cells,
                ]);
            },
        );
    },
);
