import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as CellRemoved from "authordoc/diff/changes/cell_removed";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as Vscode from "../vscode";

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
            documentBefore: string;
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
                const textBefore = documentBefore.serialize();
                diffsReceived.push({
                    session: changedSession,
                    documentBefore: textBefore,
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

        Vitest.expect(diffsReceived).toEqual([
            {
                session,
                documentBefore: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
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
            documentBefore: string;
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
                const textBefore = documentBefore.serialize();
                diffsReceived.push({ documentBefore: textBefore, diff });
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

        Vitest.expect(diffsReceived).toEqual([
            {
                documentBefore: String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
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
        let documentBeforeReceived = "";
        let diffReceived = new Diff.AuthorDocDiff([]);
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                session: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diffFromTheSession: Diff.AuthorDocDiff,
            ) => {
                documentBeforeReceived = documentBefore.serialize();
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diff);

        Vitest.expect([documentBeforeReceived, diffReceived]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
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
        let documentBeforeReceived = "";
        let diffReceived = new Diff.AuthorDocDiff([]);
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                session: AuthorFileSession.AuthorFileSession,
                documentBefore: Storydoc.Document,
                diffFromTheSession: Diff.AuthorDocDiff,
            ) => {
                documentBeforeReceived = documentBefore.serialize();
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diffWithSuggestionsApplied);

        Vitest.expect([documentBeforeReceived, diffReceived]).toEqual([
            String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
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
