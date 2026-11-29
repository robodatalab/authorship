import { describe, expect, it } from "vitest";

import { MarkdownCell } from "authordoc/cells/markdown_cell";
import { CellRemoved } from "authordoc/changes/cell_removed";
import { CellSuggestionChanged } from "authordoc/changes/cell_suggestion_changed";
import { CellTextChanged } from "authordoc/changes/cell_text_changed";
import { AuthorDocDiff } from "authordoc/diff";
import { Document } from "authordoc/storydoc";
import { Suggestion } from "authordoc/suggestion";
import { AuthorFileEditorSession } from "../../extension/vscode_runtime/author_file_editor_session";
import { files, Uri } from "./vscode";

describe("applying a diff", () => {
    it("changes a cell of a document without suggestions", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        );
    });

    it("changes a cell of a document with suggestions", async () => {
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
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    it("deleting a cell without a suggestion", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new AuthorDocDiff([
            new CellRemoved(
                0,
                new MarkdownCell("She saw the door.", false, null, "c1"),
            ),
        ]);

        session.applyDiffFromWebview(diff);
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    it("deleting a cell with a suggestion", async () => {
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
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});

describe("a document listener", () => {
    it("gets the changed document of a document without suggestions", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        let documentReceived = "";
        session.subscribeToDocument({
            onDocument: (document: Document) => {
                documentReceived = document.serialize();
            },
        });
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        expect(documentReceived).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
        );
    });

    it("gets the changed document of a document with suggestions", () => {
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
        let documentReceived = "";
        session.subscribeToDocument({
            onDocument: (document: Document) => {
                documentReceived = document.serialize();
            },
        });
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        expect(documentReceived).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    it("deleting a cell without a suggestion", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new AuthorDocDiff([
            new CellRemoved(
                0,
                new MarkdownCell("She saw the door.", false, null, "c1"),
            ),
        ]);
        let documentReceived = "";
        session.subscribeToDocument({
            onDocument: (document: Document) => {
                documentReceived = document.serialize();
            },
        });

        session.applyDiffFromWebview(diff);

        expect(documentReceived).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });

    it("deleting a cell with a suggestion", () => {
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
        let documentReceived = "";
        session.subscribeToDocument({
            onDocument: (document: Document) => {
                documentReceived = document.serialize();
            },
        });

        session.applyDiffFromWebview(diff);

        expect(documentReceived).toBe(
            `<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});

describe("a diff listener", () => {
    it("gets the change to a document without suggestions", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diffsReceived: { documentBefore: string; diff: AuthorDocDiff }[] =
            [];
        session.subscribeToDiffs({
            onDiff: (documentBefore: Document, diff: AuthorDocDiff) => {
                const textBefore = documentBefore.serialize();
                diffsReceived.push({ documentBefore: textBefore, diff });
            },
        });
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c2",
                "He heard the bell.",
                "He heard the bell twice.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        expect(diffsReceived).toEqual([
            {
                documentBefore: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                diff: new AuthorDocDiff([
                    CellTextChanged.between(
                        "c2",
                        "He heard the bell.",
                        "He heard the bell twice.",
                    ),
                ]),
            },
        ]);
    });

    it("gets the change to a document with suggestions", () => {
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
        const diffsReceived: { documentBefore: string; diff: AuthorDocDiff }[] =
            [];
        session.subscribeToDiffs({
            onDiff: (documentBefore: Document, diff: AuthorDocDiff) => {
                const textBefore = documentBefore.serialize();
                diffsReceived.push({ documentBefore: textBefore, diff });
            },
        });
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "c1",
                "She saw the door at last.",
                "She saw the door at last, slowly.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        expect(diffsReceived).toEqual([
            {
                documentBefore: `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                diff: new AuthorDocDiff([
                    new CellSuggestionChanged(
                        "c1",
                        new Suggestion(
                            "c1",
                            new AuthorDocDiff([
                                new CellTextChanged("c1", 16, "", " at last"),
                            ]),
                        ),
                        new Suggestion(
                            "c1",
                            new AuthorDocDiff([
                                new CellTextChanged(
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

    it("deleting a cell without a suggestion", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
        const diff = new AuthorDocDiff([
            new CellRemoved(
                0,
                new MarkdownCell("She saw the door.", false, null, "c1"),
            ),
        ]);
        let documentBeforeReceived = "";
        let diffReceived = new AuthorDocDiff([]);
        session.subscribeToDiffs({
            onDiff: (
                documentBefore: Document,
                diffFromTheSession: AuthorDocDiff,
            ) => {
                documentBeforeReceived = documentBefore.serialize();
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diff);

        expect([documentBeforeReceived, diffReceived]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            new AuthorDocDiff([
                new CellRemoved(
                    0,
                    new MarkdownCell("She saw the door.", false, [2, 2], "c1"),
                ),
            ]),
        ]);
    });

    it("deleting a cell with a suggestion", () => {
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
        const diffWithSuggestionsApplied = new AuthorDocDiff([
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
        let documentBeforeReceived = "";
        let diffReceived = new AuthorDocDiff([]);
        session.subscribeToDiffs({
            onDiff: (
                documentBefore: Document,
                diffFromTheSession: AuthorDocDiff,
            ) => {
                documentBeforeReceived = documentBefore.serialize();
                diffReceived = diffFromTheSession;
            },
        });

        session.applyDiffFromWebview(diffWithSuggestionsApplied);

        expect([documentBeforeReceived, diffReceived]).toEqual([
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            new AuthorDocDiff([
                new CellRemoved(
                    0,
                    new MarkdownCell("She saw the door.", false, [2, 2], "c1"),
                ),
                new CellSuggestionChanged(
                    "c1",
                    new Suggestion(
                        "c1",
                        new AuthorDocDiff([
                            new CellTextChanged("c1", 16, "", " at last"),
                        ]),
                    ),
                    undefined,
                ),
            ]),
        ]);
    });
});

describe("modifying the document", () => {
    it("replaces the document without suggestions", async () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        session.modifyDocument(() => {
            const anotherDocument = new Document(
                `<!-- cell: markdown id="c3" -->

The house was empty.
`,
            );
            return anotherDocument;
        });
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c3" -->

The house was empty.
`,
        );
    });

    it("replaces the document with suggestions", async () => {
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

        session.modifyDocument(() => {
            const anotherDocument = new Document(
                `<!-- cell: markdown id="c3" -->

The house was empty.

<!-- suggestion: id="c3" -->
<!-- change: text from="19" removed="" written=" and cold" -->
`,
            );
            return anotherDocument;
        });
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c3" -->

The house was empty.

<!-- suggestion: id="c3" -->
<!-- change: text from="19" removed="" written=" and cold" -->
`,
        );
    });

    it("a modification that throws leaves the document as it was", async () => {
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

        const modifying = () =>
            session.modifyDocument(() => {
                throw new Error("The modification failed.");
            });
        expect(modifying).toThrow("The modification failed.");
        await session.save(Uri.file("/stories/the_door.author") as never);
        const savedText = files.get("/stories/the_door.author");

        expect(savedText).toBe(
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );
    });
});
