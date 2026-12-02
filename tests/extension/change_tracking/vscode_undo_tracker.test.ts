import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as CellAdded from "authordoc/changes/cell_added";
import * as CellHeaderChanged from "authordoc/changes/cell_header_changed";
import * as CellRemoved from "authordoc/changes/cell_removed";
import * as CellsMoved from "authordoc/changes/cells_moved";
import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as Vscode from "../vscode";

Vitest.describe("undoing and redoing a change", () => {
    Vitest.it(
        "takes back a change to a cell without a suggestion, and makes it again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );

    Vitest.it(
        "takes back a change that landed in a suggestion, and makes it again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );
});

Vitest.describe("undoing and redoing several changes", () => {
    Vitest.it(
        "restores a document without suggestions after several changes are undone newest first, and redoes them in order",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door, slowly.",
                ),
            ]);
            const secondDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);
            session.applyDiffFromWebview(firstDiff);
            session.applyDiffFromWebview(secondDiff);

            editsRecorded[1].undo();
            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            editsRecorded[1].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );

    Vitest.it(
        "restores a document with suggestions after several changes are undone newest first, and redoes them in order",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);
            const secondDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);
            session.applyDiffFromWebview(firstDiff);
            session.applyDiffFromWebview(secondDiff);

            editsRecorded[1].undo();
            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            editsRecorded[1].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );
});

Vitest.describe("undoing a change back to the cell as it stands", () => {
    Vitest.it(
        "brings back the suggestion of a cell typed back to how it stands, and takes it away again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door.",
                ),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );
});

Vitest.describe("undoing a deleted cell", () => {
    Vitest.it(
        "restores a document without suggestions after deleting its first cell is undone, and deletes it again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(
                    0,
                    new MarkdownCell.MarkdownCell(
                        "She saw the door.",
                        false,
                        null,
                        "c1",
                    ),
                ),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );

    Vitest.it(
        "restores a document with suggestions after deleting its first cell is undone, and deletes it again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(
                    0,
                    new MarkdownCell.MarkdownCell(
                        "She saw the door at last.",
                        false,
                        null,
                        "c1",
                    ),
                ),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );
});

Vitest.describe("undoing moved cells", () => {
    Vitest.it(
        "restores a document without suggestions after swapping its cells is undone, and swaps them again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                new CellsMoved.CellsMoved(["c1", "c2"], ["c2", "c1"]),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );

    Vitest.it(
        "restores a document with suggestions after swapping its cells is undone, and swaps them again",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                new CellsMoved.CellsMoved(["c1", "c2"], ["c2", "c1"]),
            ]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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
        },
    );
});

Vitest.describe("undoing an added cell", () => {
    Vitest.it(
        "restores a document without suggestions after adding a cell is undone, and adds it again",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellAdded = new MarkdownCell.MarkdownCell(
                "It opened.",
                false,
                null,
                "c3",
            );
            const cellAddedChange = new CellAdded.CellAdded(1, cellAdded);
            const diff = new Diff.AuthorDocDiff([cellAddedChange]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(storyFile as never);
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c3" -->

It opened.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );

    Vitest.it(
        "restores a document with suggestions after adding a cell is undone, and adds it again",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellAdded = new MarkdownCell.MarkdownCell(
                "It opened.",
                false,
                null,
                "c3",
            );
            const cellAddedChange = new CellAdded.CellAdded(1, cellAdded);
            const diff = new Diff.AuthorDocDiff([cellAddedChange]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(storyFile as never);
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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

<!-- cell: markdown id="c3" -->

It opened.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );
});

Vitest.describe("undoing a folded cell", () => {
    Vitest.it(
        "unfolds a cell of a document without suggestions when folding it is undone, and folds it again",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellUnfolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                false,
                null,
                "c2",
            );
            const cellFolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                true,
                null,
                "c2",
            );
            const cellFoldedChange = new CellHeaderChanged.CellHeaderChanged(
                cellUnfolded,
                cellFolded,
            );
            const diff = new Diff.AuthorDocDiff([cellFoldedChange]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(storyFile as never);
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" folded="true" -->

He heard the bell.
`,
            ]);
        },
    );

    Vitest.it(
        "unfolds a cell of a document with suggestions when folding it is undone, and folds it again",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellUnfolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                false,
                null,
                "c2",
            );
            const cellFolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                true,
                null,
                "c2",
            );
            const cellFoldedChange = new CellHeaderChanged.CellHeaderChanged(
                cellUnfolded,
                cellFolded,
            );
            const diff = new Diff.AuthorDocDiff([cellFoldedChange]);
            session.applyDiffFromWebview(diff);

            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(storyFile as never);
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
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

<!-- cell: markdown id="c2" folded="true" -->

He heard the bell.
`,
            ]);
        },
    );
});

Vitest.describe("what a change to the document records", () => {
    Vitest.it(
        "records nothing when the change writes what already stood there",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const sameTextChange = CellTextChanged.CellTextChanged.between(
                "c1",
                "She saw the door.",
                "She saw the door.",
            );
            const diff = new Diff.AuthorDocDiff([sameTextChange]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(editsRecorded).toEqual([]);
        },
    );

    Vitest.it("records nothing when the change touches no cell at all", () => {
        const storyFile = Vscode.Uri.file("/stories/the_door.author");
        const session = AuthorFileSession.AuthorFileSession.fromText(
            storyFile as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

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
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
            session,
            edited as never,
        );
        session.subscribeToDiffs(undoTracker);

        session.modifyDocument((document) => document);

        Vitest.expect(editsRecorded).toEqual([]);
    });

    Vitest.it(
        "records one edit for a run of keystrokes in the one cell",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door.!",
                );
            const firstKeystroke = new Diff.AuthorDocDiff([
                firstKeystrokeChange,
            ]);
            const secondKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!",
                    "She saw the door.!!",
                );
            const secondKeystroke = new Diff.AuthorDocDiff([
                secondKeystrokeChange,
            ]);
            const thirdKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!!",
                    "She saw the door.!!!",
                );
            const thirdKeystroke = new Diff.AuthorDocDiff([
                thirdKeystrokeChange,
            ]);

            session.applyDiffFromWebview(firstKeystroke);
            session.applyDiffFromWebview(secondKeystroke);
            session.applyDiffFromWebview(thirdKeystroke);

            Vitest.expect(editsRecorded).toHaveLength(1);
        },
    );

    Vitest.it(
        "records one edit for a run of keystrokes typed into a suggestion",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last.!",
                );
            const firstKeystroke = new Diff.AuthorDocDiff([
                firstKeystrokeChange,
            ]);
            const secondKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.!",
                    "She saw the door at last.!!",
                );
            const secondKeystroke = new Diff.AuthorDocDiff([
                secondKeystrokeChange,
            ]);
            const thirdKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.!!",
                    "She saw the door at last.!!!",
                );
            const thirdKeystroke = new Diff.AuthorDocDiff([
                thirdKeystrokeChange,
            ]);

            session.applyDiffFromWebview(firstKeystroke);
            session.applyDiffFromWebview(secondKeystroke);
            session.applyDiffFromWebview(thirdKeystroke);

            Vitest.expect(editsRecorded).toHaveLength(1);
        },
    );

    Vitest.it("begins another edit at the space between two words", () => {
        const storyFile = Vscode.Uri.file("/stories/the_door.author");
        const session = AuthorFileSession.AuthorFileSession.fromText(
            storyFile as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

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
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
            session,
            edited as never,
        );
        session.subscribeToDiffs(undoTracker);
        const firstKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.",
            "She saw the door.!",
        );
        const firstKeystroke = new Diff.AuthorDocDiff([firstKeystrokeChange]);
        const secondKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.!",
            "She saw the door.!!",
        );
        const secondKeystroke = new Diff.AuthorDocDiff([secondKeystrokeChange]);
        const spaceKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.!!",
            "She saw the door.!! ",
        );
        const spaceKeystroke = new Diff.AuthorDocDiff([spaceKeystrokeChange]);
        const nextWordKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.!! ",
            "She saw the door.!! T",
        );
        const nextWordKeystroke = new Diff.AuthorDocDiff([
            nextWordKeystrokeChange,
        ]);

        session.applyDiffFromWebview(firstKeystroke);
        session.applyDiffFromWebview(secondKeystroke);
        session.applyDiffFromWebview(spaceKeystroke);
        session.applyDiffFromWebview(nextWordKeystroke);

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it(
        "begins another edit when the author types in another cell",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeInTheDoorChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door.!",
                );
            const firstKeystrokeInTheDoor = new Diff.AuthorDocDiff([
                firstKeystrokeInTheDoorChange,
            ]);
            const secondKeystrokeInTheDoorChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!",
                    "She saw the door.!!",
                );
            const secondKeystrokeInTheDoor = new Diff.AuthorDocDiff([
                secondKeystrokeInTheDoorChange,
            ]);
            const firstKeystrokeInTheBellChange =
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell.!",
                );
            const firstKeystrokeInTheBell = new Diff.AuthorDocDiff([
                firstKeystrokeInTheBellChange,
            ]);
            const secondKeystrokeInTheBellChange =
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.!",
                    "He heard the bell.!!",
                );
            const secondKeystrokeInTheBell = new Diff.AuthorDocDiff([
                secondKeystrokeInTheBellChange,
            ]);

            session.applyDiffFromWebview(firstKeystrokeInTheDoor);
            session.applyDiffFromWebview(secondKeystrokeInTheDoor);
            session.applyDiffFromWebview(firstKeystrokeInTheBell);
            session.applyDiffFromWebview(secondKeystrokeInTheBell);

            Vitest.expect(editsRecorded).toHaveLength(2);
        },
    );

    Vitest.it(
        "begins another edit when a command changed the document in between",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door.!",
                );
            const firstKeystroke = new Diff.AuthorDocDiff([
                firstKeystrokeChange,
            ]);
            const secondKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!",
                    "She saw the door.!!",
                );
            const secondKeystroke = new Diff.AuthorDocDiff([
                secondKeystrokeChange,
            ]);
            const thirdKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!!",
                    "She saw the door.!!!",
                );
            const thirdKeystroke = new Diff.AuthorDocDiff([
                thirdKeystrokeChange,
            ]);
            const fourthKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!!!",
                    "She saw the door.!!!!",
                );
            const fourthKeystroke = new Diff.AuthorDocDiff([
                fourthKeystrokeChange,
            ]);

            session.applyDiffFromWebview(firstKeystroke);
            session.applyDiffFromWebview(secondKeystroke);
            session.modifyDocument((document) => {
                const [, heHeard] = document.cells;
                const heHeardFolded = heHeard.withFolded(true);
                const documentFolded = document.withCell(heHeardFolded);
                return documentFolded;
            });
            session.applyDiffFromWebview(thirdKeystroke);
            session.applyDiffFromWebview(fourthKeystroke);

            Vitest.expect(editsRecorded).toHaveLength(3);
        },
    );

    Vitest.it(
        "begins another edit once the document has been saved",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door.!",
                );
            const firstKeystroke = new Diff.AuthorDocDiff([
                firstKeystrokeChange,
            ]);
            const secondKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!",
                    "She saw the door.!!",
                );
            const secondKeystroke = new Diff.AuthorDocDiff([
                secondKeystrokeChange,
            ]);
            const thirdKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!!",
                    "She saw the door.!!!",
                );
            const thirdKeystroke = new Diff.AuthorDocDiff([
                thirdKeystrokeChange,
            ]);
            const fourthKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.!!!",
                    "She saw the door.!!!!",
                );
            const fourthKeystroke = new Diff.AuthorDocDiff([
                fourthKeystrokeChange,
            ]);

            session.applyDiffFromWebview(firstKeystroke);
            session.applyDiffFromWebview(secondKeystroke);
            await session.save(storyFile as never);
            session.applyDiffFromWebview(thirdKeystroke);
            session.applyDiffFromWebview(fourthKeystroke);

            Vitest.expect(editsRecorded).toHaveLength(2);
        },
    );

    Vitest.it("begins another edit once the author has undone one", () => {
        const storyFile = Vscode.Uri.file("/stories/the_door.author");
        const session = AuthorFileSession.AuthorFileSession.fromText(
            storyFile as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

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
        const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
            session,
            edited as never,
        );
        session.subscribeToDiffs(undoTracker);
        const firstKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.",
            "She saw the door.!",
        );
        const firstKeystroke = new Diff.AuthorDocDiff([firstKeystrokeChange]);
        const secondKeystrokeChange = CellTextChanged.CellTextChanged.between(
            "c1",
            "She saw the door.!",
            "She saw the door.!!",
        );
        const secondKeystroke = new Diff.AuthorDocDiff([secondKeystrokeChange]);

        session.applyDiffFromWebview(firstKeystroke);
        session.applyDiffFromWebview(secondKeystroke);
        editsRecorded[0].undo();
        session.applyDiffFromWebview(firstKeystroke);
        session.applyDiffFromWebview(secondKeystroke);

        Vitest.expect(editsRecorded).toHaveLength(2);
    });
});

Vitest.describe("undoing and redoing a run of typing", () => {
    Vitest.it(
        "takes back the whole run the author typed, and writes it again",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door.w",
                );
            const firstKeystroke = new Diff.AuthorDocDiff([
                firstKeystrokeChange,
            ]);
            const secondKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.w",
                    "She saw the door.wa",
                );
            const secondKeystroke = new Diff.AuthorDocDiff([
                secondKeystrokeChange,
            ]);
            const thirdKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.wa",
                    "She saw the door.way",
                );
            const thirdKeystroke = new Diff.AuthorDocDiff([
                thirdKeystrokeChange,
            ]);
            session.applyDiffFromWebview(firstKeystroke);
            session.applyDiffFromWebview(secondKeystroke);
            session.applyDiffFromWebview(thirdKeystroke);

            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const undone = Vscode.files.get("/stories/the_door.author");
            editsRecorded[0].redo();
            await session.save(storyFile as never);
            const redone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([undone, redone]).toEqual([
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                `<!-- cell: markdown id="c1" -->

She saw the door.way

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );

    Vitest.it(
        "takes back one run of typing at a time, newest first",
        async () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstSpaceKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door.",
                    "She saw the door. ",
                );
            const firstSpaceKeystroke = new Diff.AuthorDocDiff([
                firstSpaceKeystrokeChange,
            ]);
            const firstWordKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door. ",
                    "She saw the door. I",
                );
            const firstWordKeystroke = new Diff.AuthorDocDiff([
                firstWordKeystrokeChange,
            ]);
            const secondSpaceKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door. I",
                    "She saw the door. I ",
                );
            const secondSpaceKeystroke = new Diff.AuthorDocDiff([
                secondSpaceKeystrokeChange,
            ]);
            const secondWordKeystrokeChange =
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door. I ",
                    "She saw the door. I o",
                );
            const secondWordKeystroke = new Diff.AuthorDocDiff([
                secondWordKeystrokeChange,
            ]);
            session.applyDiffFromWebview(firstSpaceKeystroke);
            session.applyDiffFromWebview(firstWordKeystroke);
            session.applyDiffFromWebview(secondSpaceKeystroke);
            session.applyDiffFromWebview(secondWordKeystroke);

            editsRecorded[1].undo();
            await session.save(storyFile as never);
            const newestRunUndone = Vscode.files.get(
                "/stories/the_door.author",
            );
            editsRecorded[0].undo();
            await session.save(storyFile as never);
            const bothRunsUndone = Vscode.files.get("/stories/the_door.author");

            Vitest.expect([newestRunUndone, bothRunsUndone]).toEqual([
                `<!-- cell: markdown id="c1" -->

She saw the door. I

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );
});
