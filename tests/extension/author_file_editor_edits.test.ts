import * as Vitest from "vitest";

import * as AuthorFileSession from "../../extension/document_session/author_file_session";
import * as AuthorFileWatcher from "../../extension/document_session/change_tracking/author_file_watcher";
import * as VscodeUndoTracker from "../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as VscodeCommandExecutor from "../../extension/messaging/vscode_command_executor";
import * as Storydoc from "authordoc/storydoc";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import * as Vscode from "./vscode";

Vitest.describe("undoing and redoing what the author did", () => {
    Vitest.it("takes back a cell the author put in, and puts it back where it stood", () => {
        const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            `<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
        session.subscribeToDiffs(undoTracker);
        const asItStood = session.document.cells;

        session.modifyDocument((story) => {
            const [chapter, sheSaw, heHeard] = story.cells;
            const note = new NoteCell.NoteCell();
            story.setCells([chapter, note, sheSaw, heHeard]);
            return story;
        });
        const withTheNote = session.document.cells;

        Vitest.expect(withTheNote).toHaveLength(4);
        Vitest.expect(withTheNote[1]).toBeInstanceOf(NoteCell.NoteCell);

        editsRecorded[0].undo();
        Vitest.expect(session.document.cells).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cells).toEqual(withTheNote);
    });

    Vitest.it("writes back a cell the author deleted, where it stood", () => {
        const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            `<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
        session.subscribeToDiffs(undoTracker);
        const asItStood = session.document.cells;

        session.modifyDocument((story) => {
            const [chapter, , heHeard] = story.cells;
            story.setCells([chapter, heHeard]);
            return story;
        });

        const withoutSheSaw = Storydoc.Document.deserialize(`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
        Vitest.expect(session.document.cells).toEqual(withoutSheSaw.cells);

        editsRecorded[0].undo();
        Vitest.expect(session.document.cells).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cells).toEqual(withoutSheSaw.cells);
    });

    Vitest.it("puts a cell the author moved back in the order it stood in", () => {
        const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            `<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
        session.subscribeToDiffs(undoTracker);
        const asItStood = session.document.cells;

        session.modifyDocument((story) => {
            const [chapter, sheSaw, heHeard] = story.cells;
            story.setCells([heHeard, chapter, sheSaw]);
            return story;
        });

        Vitest.expect(session.document.cells.map((cell) => cell.uniqueId)).toEqual([
            "c2",
            "c0",
            "c1",
        ]);

        editsRecorded[0].undo();
        Vitest.expect(session.document.cells).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cells.map((cell) => cell.uniqueId)).toEqual([
            "c2",
            "c0",
            "c1",
        ]);
    });

    Vitest.it("unfolds a cell the author folded, and folds it again", () => {
        const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            `<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
        session.subscribeToDiffs(undoTracker);
        const asItStood = session.document.cells;

        session.modifyDocument((story) => {
            const [chapter] = story.cells;
            chapter.setFolded(true);
            return story;
        });

        Vitest.expect(session.document.cellWithId("c0")?.getFolded()).toBe(true);

        editsRecorded[0].undo();
        Vitest.expect(session.document.cells).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cellWithId("c0")?.getFolded()).toBe(true);
    });

    Vitest.it("external file changes are registered as new undo steps", async () => {
        Vscode.watchersOnTheFiles.length = 0;
        const storyFile = Vscode.Uri.file("/stories/the_door.author");
        const session = AuthorFileSession.AuthorFileSession.fromText(
            storyFile as never,
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
        );
        const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
        session.subscribeToDiffs(undoTracker);
        const log = Vscode.window.createOutputChannel("Authorship");
        const commandExecutor = new VscodeCommandExecutor.VsCodeCommandExecutor(
            session,
            log as never,
        );
        AuthorFileWatcher.watchTheAuthorFileForChanges(session, commandExecutor);
        Vscode.files.set(
            "/stories/the_door.author",
            `<!-- cell: markdown id="c1" -->

6 7 8 9 10
`,
        );

        await Vscode.watchersOnTheFiles[0].theFileChanged();

        editsRecorded[0].undo();
        const undone = session.document.cells;
        editsRecorded[0].redo();
        const redone = session.document.cells;
        const storyBeforeTheChange = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
        );
        const storyAfterTheChange = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

6 7 8 9 10
`,
        );
        Vitest.expect([undone, redone]).toEqual([storyBeforeTheChange.cells, storyAfterTheChange.cells]);
    });

    Vitest.it("external file changes are ignored once the file watcher is detached", async () => {
        Vscode.watchersOnTheFiles.length = 0;
        const storyFile = Vscode.Uri.file("/stories/the_door.author");
        const session = AuthorFileSession.AuthorFileSession.fromText(
            storyFile as never,
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
        );
        const log = Vscode.window.createOutputChannel("Authorship");
        const commandExecutor = new VscodeCommandExecutor.VsCodeCommandExecutor(
            session,
            log as never,
        );
        const subscription = AuthorFileWatcher.watchTheAuthorFileForChanges(
            session,
            commandExecutor,
        );
        subscription.dispose();
        Vscode.files.set(
            "/stories/the_door.author",
            `<!-- cell: markdown id="c1" -->

6 7 8 9 10
`,
        );

        await Vscode.watchersOnTheFiles[0].theFileChanged();

        const storyAsItWas = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
        );
        Vitest.expect(session.document.cells).toEqual(storyAsItWas.cells);
    });
});

Vitest.describe("the suggestions the document holds", () => {

    Vitest.it("are kept from the file opened", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        const cellsWithASuggestion = session.document.cells.filter((cell) => cell.hasSuggestion());
        const kept = cellsWithASuggestion.map((cell) => cell.uniqueId);

        Vitest.expect(kept).toEqual(["c1"]);
    });

    Vitest.it("take a change that touches no cell but a suggestion", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/expat_pet.author") as never,
            `<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        session.modifyDocument((document) => {
            const heHeard = document.cellWithId("c2")!;
            heHeard.startSuggestion();
            return document;
        });

        const cellsWithASuggestion = session.document.cells.filter((cell) => cell.hasSuggestion());
        const suggested = cellsWithASuggestion.map((cell) => cell.uniqueId);
        Vitest.expect(suggested).toEqual(["c2"]);
    });

    Vitest.describe("undone and redone", () => {

        Vitest.it("undo and redo on cell suggestions", () => {
            const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
            const editsRecorded: { undo(): void; redo(): void }[] = [];
            edited.event((edit) => editsRecorded.push(edit));
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/expat_pet.author") as never,
                String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
            session.subscribeToDiffs(undoTracker);

            session.modifyDocument((document) => {
                const cellShown = document.cellWithId("c1") as MarkdownCell.MarkdownCell;
                cellShown.setMarkdownText("She saw the door at last, once.");
                return document;
            });
            editsRecorded[0].undo();

            const storyWithASuggestion = Storydoc.Document.deserialize(String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
            Vitest.expect(session.document.cells).toEqual(storyWithASuggestion.cells);

            editsRecorded[0].redo();

            const storyWithTheSuggestionChanged = Storydoc.Document.deserialize(
                String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last, once.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
            Vitest.expect(session.document.cells).toEqual(storyWithTheSuggestionChanged.cells);
        });

        Vitest.it("take back, as one edit, a change to a cell with a suggestion and to a cell without one", () => {
            const edited = new Vscode.EventEmitter<{ undo(): void; redo(): void }>();
            const editsRecorded: { undo(): void; redo(): void }[] = [];
            edited.event((edit) => editsRecorded.push(edit));
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/expat_pet.author") as never,
                String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
            session.subscribeToDiffs(undoTracker);

            session.modifyDocument((document) => {
                const sheSaw = document.cellWithId("c1") as MarkdownCell.MarkdownCell;
                const heHeard = document.cellWithId("c2") as MarkdownCell.MarkdownCell;
                sheSaw.setMarkdownText("She saw the door at last, once.");
                heHeard.setMarkdownText("He heard the bell twice.");
                return document;
            });

            Vitest.expect(editsRecorded).toHaveLength(1);

            editsRecorded[0].undo();

            const storyWithASuggestion = Storydoc.Document.deserialize(String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
            Vitest.expect(session.document.cells).toEqual(storyWithASuggestion.cells);

            editsRecorded[0].redo();

            const storyWithBothCellsChanged = Storydoc.Document.deserialize(
                String.raw`<!-- cell: chapter id="c0" title="One" -->

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last, once.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
            );
            Vitest.expect(session.document.cells).toEqual(storyWithBothCellsChanged.cells);
        });
    });
});
