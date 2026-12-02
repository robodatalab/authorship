import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as CellRemoved from "authordoc/changes/cell_removed";
import * as CellSuggestionChanged from "authordoc/changes/cell_suggestion_changed";
import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as Suggestion from "authordoc/suggestion";
import * as AuthorFileSession from "../../extension/vscode_runtime/author_file_session";
import * as Vscode from "./vscode";

Vitest.describe("applying a diff", () => {
    Vitest.it("changes a cell of a document without suggestions", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        );
    });

    Vitest.it("changes a cell of a document with suggestions", async () => {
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
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    Vitest.it("deleting a cell without a suggestion", async () => {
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
                new MarkdownCell.MarkdownCell(
                    "She saw the door.",
                    false,
                    null,
                    "c1",
                ),
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    Vitest.it("deleting a cell with a suggestion", async () => {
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
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});

Vitest.describe("a document listener", () => {
    Vitest.it(
        "gets the changed document of a document without suggestions",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
            let documentReceived = "";
            session.subscribeToDocument({
                onAttached: () => undefined,
                onDetached: () => undefined,
                onDocument: (document: Storydoc.Document) => {
                    documentReceived = document.serialize();
                },
            });
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(documentReceived).toBe(
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
            );
        },
    );

    Vitest.it(
        "gets the changed document of a document with suggestions",
        () => {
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
            let documentReceived = "";
            session.subscribeToDocument({
                onAttached: () => undefined,
                onDetached: () => undefined,
                onDocument: (document: Storydoc.Document) => {
                    documentReceived = document.serialize();
                },
            });
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(documentReceived).toBe(
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
        },
    );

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
                new MarkdownCell.MarkdownCell(
                    "She saw the door.",
                    false,
                    null,
                    "c1",
                ),
            ),
        ]);
        let documentReceived = "";
        session.subscribeToDocument({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDocument: (document: Storydoc.Document) => {
                documentReceived = document.serialize();
            },
        });

        session.applyDiffFromWebview(diff);

        Vitest.expect(documentReceived).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    Vitest.it("deleting a cell with a suggestion", () => {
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
        let documentReceived = "";
        session.subscribeToDocument({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDocument: (document: Storydoc.Document) => {
                documentReceived = document.serialize();
            },
        });

        session.applyDiffFromWebview(diff);

        Vitest.expect(documentReceived).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});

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
            documentBefore: string;
            diff: Diff.AuthorDocDiff;
        }[] = [];
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                documentBefore: Storydoc.Document,
                diff: Diff.AuthorDocDiff,
            ) => {
                const textBefore = documentBefore.serialize();
                diffsReceived.push({ documentBefore: textBefore, diff });
            },
        });
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        Vitest.expect(diffsReceived).toEqual([
            {
                documentBefore: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                diff: new Diff.AuthorDocDiff([
                    CellTextChanged.CellTextChanged.between(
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
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
                documentBefore: Storydoc.Document,
                diff: Diff.AuthorDocDiff,
            ) => {
                const textBefore = documentBefore.serialize();
                diffsReceived.push({ documentBefore: textBefore, diff });
            },
        });
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        Vitest.expect(diffsReceived).toEqual([
            {
                documentBefore: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                diff: new Diff.AuthorDocDiff([
                    new CellSuggestionChanged.CellSuggestionChanged(
                        "c1",
                        new Suggestion.Suggestion(
                            "c1",
                            new Diff.AuthorDocDiff([
                                new CellTextChanged.CellTextChanged(
                                    "c1",
                                    16,
                                    "",
                                    " at last",
                                ),
                            ]),
                        ),
                        new Suggestion.Suggestion(
                            "c1",
                            new Diff.AuthorDocDiff([
                                new CellTextChanged.CellTextChanged(
                                    "c1",
                                    16,
                                    "",
                                    " at last, slowly",
                                ),
                            ]),
                        ),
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
                new MarkdownCell.MarkdownCell(
                    "She saw the door.",
                    false,
                    null,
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
                        [2, 2],
                        "c1",
                    ),
                ),
            ]),
        ]);
    });

    Vitest.it("deleting a cell with a suggestion", () => {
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
        const diffWithSuggestionsApplied = new Diff.AuthorDocDiff([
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
        let documentBeforeReceived = "";
        let diffReceived = new Diff.AuthorDocDiff([]);
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDetached: () => undefined,
            onDiff: (
                documentBefore: Storydoc.Document,
                diffFromTheSession: Diff.AuthorDocDiff,
            ) => {
                documentBeforeReceived = documentBefore.serialize();
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diffWithSuggestionsApplied);

        Vitest.expect([documentBeforeReceived, diffReceived]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            new Diff.AuthorDocDiff([
                new CellRemoved.CellRemoved(
                    0,
                    new MarkdownCell.MarkdownCell(
                        "She saw the door.",
                        false,
                        [2, 2],
                        "c1",
                    ),
                ),
                new CellSuggestionChanged.CellSuggestionChanged(
                    "c1",
                    new Suggestion.Suggestion(
                        "c1",
                        new Diff.AuthorDocDiff([
                            new CellTextChanged.CellTextChanged(
                                "c1",
                                16,
                                "",
                                " at last",
                            ),
                        ]),
                    ),
                    undefined,
                ),
            ]),
        ]);
    });
});

Vitest.describe("modifying the document", () => {
    Vitest.it("replaces the document without suggestions", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        session.modifyDocument(() => {
            const anotherDocument = new Storydoc.Document(
                `<!-- cell: markdown id="c3" -->

The house was empty.
`,
            );
            return anotherDocument;
        });
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c3" -->

The house was empty.
`,
        );
    });

    Vitest.it("replaces the document with suggestions", async () => {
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

        session.modifyDocument(() => {
            const anotherDocument = new Storydoc.Document(
                `<!-- cell: markdown id="c3" -->

The house was empty.

<!-- suggestion: id="c3" -->
<!-- change: text from="19" removed="" written=" and cold" -->
`,
            );
            return anotherDocument;
        });
        await session.save(
            Vscode.Uri.file("/stories/the_door.author") as never,
        );
        const savedText = Vscode.files.get("/stories/the_door.author");

        Vitest.expect(savedText).toBe(
            `<!-- cell: markdown id="c3" -->

The house was empty.

<!-- suggestion: id="c3" -->
<!-- change: text from="19" removed="" written=" and cold" -->
`,
        );
    });

    Vitest.it(
        "a modification that throws leaves the document as it was",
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

            const modifying = () =>
                session.modifyDocument(() => {
                    throw new Error("The modification failed.");
                });
            Vitest.expect(modifying).toThrow("The modification failed.");
            await session.save(
                Vscode.Uri.file("/stories/the_door.author") as never,
            );
            const savedText = Vscode.files.get("/stories/the_door.author");

            Vitest.expect(savedText).toBe(
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );
        },
    );
});

Vitest.describe("attaching and detaching a listener", () => {
    Vitest.it(
        "tells a document listener when it is attached and when it is detached",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            const notifications: string[] = [];
            const subscription = session.subscribeToDocument({
                onAttached: () => {
                    notifications.push("attached");
                },
                onDocument: () => {
                    notifications.push("document");
                },
                onDetached: () => {
                    notifications.push("detached");
                },
            });

            subscription.dispose();

            Vitest.expect(notifications).toEqual([
                "attached",
                "document",
                "detached",
            ]);
        },
    );

    Vitest.it(
        "tells a diff listener when it is attached and when it is detached",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            const notifications: string[] = [];
            const subscription = session.subscribeToDiffs({
                onAttached: () => {
                    notifications.push("attached");
                },
                onDiff: () => {
                    notifications.push("diff");
                },
                onDetached: () => {
                    notifications.push("detached");
                },
            });

            subscription.dispose();

            Vitest.expect(notifications).toEqual(["attached", "detached"]);
        },
    );
});
