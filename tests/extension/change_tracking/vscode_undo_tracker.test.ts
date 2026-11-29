import { describe, expect, it } from "vitest";

import { MarkdownCell } from "authordoc/cells/markdown_cell";
import { CellRemoved } from "authordoc/changes/cell_removed";
import { CellsMoved } from "authordoc/changes/cells_moved";
import { CellTextChanged } from "authordoc/changes/cell_text_changed";
import { AuthorDocDiff } from "authordoc/diff";
import { AuthorFileEditorSession } from "../../../extension/vscode_runtime/author_file_editor_session";
import { VsCodeUndoTracker } from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import { EventEmitter, files, Uri } from "../vscode";

describe("undoing and redoing a change", () => {
    it("takes back a change to a cell without a suggestion, and makes it again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        ]);
    });

    it("takes back a change that landed in a suggestion, and makes it again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        ]);
    });
});

describe("undoing and redoing several changes", () => {
    it("restores a document without suggestions after several changes are undone newest first, and redoes them in order", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const firstDiff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door.",
                "She saw the door, slowly.",
            ),
        ]);
        const secondDiff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);
        session.applyDiffFromWebview(firstDiff);
        session.applyDiffFromWebview(secondDiff);

        editsRecorded[1].undo();
        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        editsRecorded[1].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c1" -->

She saw the door, slowly.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        ]);
    });

    it("restores a document with suggestions after several changes are undone newest first, and redoes them in order", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const firstDiff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);
        const secondDiff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);
        session.applyDiffFromWebview(firstDiff);
        session.applyDiffFromWebview(secondDiff);

        editsRecorded[1].undo();
        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        editsRecorded[1].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        ]);
    });
});

describe("undoing a change back to the cell as it stands", () => {
    it("brings back the suggestion of a cell typed back to how it stands, and takes it away again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door.",
            ),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        ]);
    });
});

describe("undoing a deleted cell", () => {
    it("restores a document without suggestions after deleting its first cell is undone, and deletes it again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            new CellRemoved(
                0,
                new MarkdownCell("She saw the door.", false, null, "c1"),
            ),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        ]);
    });

    it("restores a document with suggestions after deleting its first cell is undone, and deletes it again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            new CellRemoved(
                0,
                new MarkdownCell(
                    "She saw the door at last.",
                    false,
                    null,
                    "c1",
                ),
            ),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        ]);
    });
});

describe("undoing moved cells", () => {
    it("restores a document without suggestions after swapping its cells is undone, and swaps them again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            new CellsMoved(["c1", "c2"], ["c2", "c1"]),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- cell: markdown id="c1" -->

She saw the door.
`,
        ]);
    });

    it("restores a document with suggestions after swapping its cells is undone, and swaps them again", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const edited = new EventEmitter<{ undo(): void; redo(): void }>();
        const editsRecorded: { undo(): void; redo(): void }[] = [];
        edited.event((edit) => editsRecorded.push(edit));
        const undoTracker = new VsCodeUndoTracker(session, edited as never);
        session.subscribeToDiffs(undoTracker);
        const diff = new AuthorDocDiff([
            new CellsMoved(["c1", "c2"], ["c2", "c1"]),
        ]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const undone = files.get("/stories/the_door.author");
        editsRecorded[0].redo();
        await session.save(Uri.file("/stories/the_door.author") as never);
        const redone = files.get("/stories/the_door.author");

        expect([undone, redone]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            `<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->
`,
        ]);
    });
});
