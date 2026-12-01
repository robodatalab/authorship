import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as WordCounts from "../../../extension/vscode_runtime/representation_synchronizers/word_counts_synchronizer";
import * as Vscode from "../vscode";

Vitest.describe("WordCounts", () => {
    Vitest.it(
        "counts the words of every section and of the whole document",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                    Vscode.Uri.file("/stories/the_door.author") as never,
                    `<!-- cell: part title="The Morning" id="p1" -->

<!-- cell: chapter title="Waking" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: markdown id="m2" -->

He heard the bell — twice.

<!-- cell: chapter title="Breakfast" id="c2" -->

<!-- cell: markdown id="m3" -->

Toast.

<!-- cell: part title="The Evening" id="p2" -->

<!-- cell: chapter title="Drinks" id="c3" -->

<!-- cell: markdown id="m4" -->

They drank.
`,
                );
            let lastMessageSent: unknown;
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        lastMessageSent = message;
                    },
                },
            };
            const wordCounts = new WordCounts.WordCounts(panel as never);

            session.subscribeToDocument(wordCounts);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setWordCounts",
                wordsInEverySection: { p1: 10, c1: 9, c2: 1, p2: 2, c3: 2 },
                wordsInTheDocument: 12,
            });
        },
    );

    Vitest.it("leaves out every kind of cell but markdown", () => {
        const session =
            AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: note id="n1" -->

Remember the door and the bell.

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: blurb id="b1" -->

A woman loses her name.
`,
            );
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: unknown) => {
                    lastMessageSent = message;
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);

        session.subscribeToDocument(wordCounts);

        Vitest.expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: { c1: 4 },
            wordsInTheDocument: 4,
        });
    });

    Vitest.it(
        "counts the words of a story nobody divided into sections",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                    Vscode.Uri.file("/stories/the_door.author") as never,
                    `<!-- cell: markdown id="m1" -->

She saw the door.
`,
                );
            let lastMessageSent: unknown;
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        lastMessageSent = message;
                    },
                },
            };
            const wordCounts = new WordCounts.WordCounts(panel as never);

            session.subscribeToDocument(wordCounts);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setWordCounts",
                wordsInEverySection: {},
                wordsInTheDocument: 4,
            });
        },
    );

    Vitest.it("counts again once the author has written more", () => {
        const session =
            AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: unknown) => {
                    lastMessageSent = message;
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.between(
                "m1",
                "She saw the door.",
                "She saw the door open.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        Vitest.expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: { c1: 5 },
            wordsInTheDocument: 5,
        });
    });

    Vitest.it("forgets a section the author has deleted", () => {
        const session =
            AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: unknown) => {
                    lastMessageSent = message;
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);

        session.modifyDocument(() => {
            const documentWithoutTheChapter = new Storydoc.Document(
                `<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
            return documentWithoutTheChapter;
        });

        Vitest.expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: {},
            wordsInTheDocument: 4,
        });
    });
});
