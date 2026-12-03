import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CellAdded from "authordoc/diff/changes/cell_added";
import * as CellHeaderChanged from "authordoc/diff/changes/cell_header_changed";
import * as CellRemoved from "authordoc/diff/changes/cell_removed";
import * as CellsMoved from "authordoc/diff/changes/cells_moved";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last, slowly.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            ]);
        },
    );

    Vitest.it("undo and redo register no new undo step", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

1 2 3 4 5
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
        const change = CellTextChanged.CellTextChanged.fromTexts(
            "c1",
            "1 2 3 4 5",
            "6 7 8 9 10",
        );
        const diff = new Diff.AuthorDocDiff([change]);
        session.applyDiffFromWebview(diff);

        editsRecorded[0].undo();
        editsRecorded[0].redo();

        Vitest.expect(editsRecorded).toHaveLength(1);
    });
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
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "She saw the door.",
                    "She saw the door, slowly.",
                ),
            ]);
            const secondDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const firstDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);
            const secondDiff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last, slowly.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door.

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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const sheSaw = new MarkdownCell.MarkdownCell(
                "She saw the door.",
                false,
                "c1",
            );
            sheSaw.startSuggestion();
            sheSaw.setMarkdownText("She saw the door at last.");
            const diff = new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(0, sheSaw),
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.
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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellAdded = new MarkdownCell.MarkdownCell(
                "It opened.",
                false,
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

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
                "c2",
            );
            const cellFolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                true,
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
            const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                session,
                edited as never,
            );
            session.subscribeToDiffs(undoTracker);
            const cellUnfolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                false,
                "c2",
            );
            const cellFolded = new MarkdownCell.MarkdownCell(
                "He heard the bell.",
                true,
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
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" folded="true" -->

He heard the bell.
`,
            ]);
        },
    );
});
