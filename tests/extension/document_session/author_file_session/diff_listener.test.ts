import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CellRemoved from "authordoc/diff/changes/cell_removed";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as Vscode from "../../vscode";

Vitest.describe("a diff listener", () => {
    Vitest.it("gets the change to a document without suggestions", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diffsReceived: {
            session: AuthorFileSession.AuthorFileSession;
            cellsBefore: readonly Storydoc.Cell[];
            diff: Diff.AuthorDocDiff;
        }[] = [];
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                changedSession: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diff: Diff.AuthorDocDiff,
            ) => {
                const cellsBefore = documentBefore.cells;
                diffsReceived.push({
                    session: changedSession,
                    cellsBefore,
                    diff,
                });
            },
        });
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.fromTexts(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        const storyBefore = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        Vitest.expect(diffsReceived).toEqual([
            {
                session,
                cellsBefore: storyBefore.cells,
                diff: new Diff.AuthorDocDiff([
                    CellTextChanged.CellTextChanged.fromTexts(
                        "c2",
                        "He heard the bell.",
                        "He heard the bell twice.",
                    ),
                ]),
            },
        ]);
    });

    Vitest.it("gets the change to a document with suggestions", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diffsReceived: {
            cellsBefore: readonly Storydoc.Cell[];
            diff: Diff.AuthorDocDiff;
        }[] = [];
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                session: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diff: Diff.AuthorDocDiff,
            ) => {
                const cellsBefore = documentBefore.cells;
                diffsReceived.push({ cellsBefore, diff });
            },
        });
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.fromTexts(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        const storyBefore = Storydoc.Document.deserialize(
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        Vitest.expect(diffsReceived).toEqual([
            {
                cellsBefore: storyBefore.cells,
                diff: new Diff.AuthorDocDiff([
                    CellTextChanged.CellTextChanged.fromTexts(
                        "c1",
                        "She saw the door at last.",
                        "She saw the door at last, slowly.",
                    ),
                ]),
            },
        ]);
    });

    Vitest.it("deleting a cell without a suggestion", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            new CellRemoved.CellRemoved(
                0,
                new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
            ),
        ]);
        let cellsBeforeReceived: readonly Storydoc.Cell[] = [];
        let diffReceived = new Diff.AuthorDocDiff([]);
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                session: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diffFromTheSession: Diff.AuthorDocDiff,
            ) => {
                cellsBeforeReceived = documentBefore.cells;
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diff);

        const storyBefore = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        Vitest.expect([cellsBeforeReceived, diffReceived]).toEqual([
            storyBefore.cells,
            new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(
                    0,
                    new MarkdownCell.MarkdownCell(
                        "She saw the door.",
                        false,
                        "c1",
                    ),
                ),
            ]),
        ]);
    });

    Vitest.it("deleting a cell with a suggestion", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diffWithSuggestionsApplied = new Diff.AuthorDocDiff([
            new CellRemoved.CellRemoved(
                0,
                new MarkdownCell.MarkdownCell(
                    "She saw the door at last.",
                    false,
                    "c1",
                ),
            ),
        ]);
        let cellsBeforeReceived: readonly Storydoc.Cell[] = [];
        let diffReceived = new Diff.AuthorDocDiff([]);
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                session: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diffFromTheSession: Diff.AuthorDocDiff,
            ) => {
                cellsBeforeReceived = documentBefore.cells;
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diffWithSuggestionsApplied);

        const storyBefore = Storydoc.Document.deserialize(
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        Vitest.expect([cellsBeforeReceived, diffReceived]).toEqual([
            storyBefore.cells,
            new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(
                    0,
                    new MarkdownCell.MarkdownCell(
                        "She saw the door at last.",
                        false,
                        "c1",
                    ),
                ),
            ]),
        ]);
    });
});
