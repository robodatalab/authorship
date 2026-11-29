import { describe, expect, it } from "vitest";

import { CellTextChanged } from "authordoc/changes/cell_text_changed";
import { AuthorDocDiff } from "authordoc/diff";
import { Document } from "authordoc/storydoc";
import { AuthorFileEditorSession } from "../../../extension/vscode_runtime/author_file_editor_session";
import { WordCounts } from "../../../extension/vscode_runtime/external_representations/word_counts";
import { Uri } from "../vscode";

describe("WordCounts", () => {
    it("counts the words of every section and of the whole document", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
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
        const wordCounts = new WordCounts(panel as never);

        session.subscribeToDocument(wordCounts);

        expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: { p1: 10, c1: 9, c2: 1, p2: 2, c3: 2 },
            wordsInTheDocument: 12,
        });
    });

    it("leaves out every kind of cell but markdown", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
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
        const wordCounts = new WordCounts(panel as never);

        session.subscribeToDocument(wordCounts);

        expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: { c1: 4 },
            wordsInTheDocument: 4,
        });
    });

    it("counts the words of a story nobody divided into sections", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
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
        const wordCounts = new WordCounts(panel as never);

        session.subscribeToDocument(wordCounts);

        expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: {},
            wordsInTheDocument: 4,
        });
    });

    it("counts again once the author has written more", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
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
        const wordCounts = new WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);
        const diff = new AuthorDocDiff([
            CellTextChanged.between(
                "m1",
                "She saw the door.",
                "She saw the door open.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: { c1: 5 },
            wordsInTheDocument: 5,
        });
    });

    it("forgets a section the author has deleted", () => {
        const session = AuthorFileEditorSession.fromText(
            Uri.file("/stories/the_door.author") as never,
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
        const wordCounts = new WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);

        session.modifyDocument(() => {
            const documentWithoutTheChapter = new Document(
                `<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
            return documentWithoutTheChapter;
        });

        expect(lastMessageSent).toEqual({
            type: "setWordCounts",
            wordsInEverySection: {},
            wordsInTheDocument: 4,
        });
    });
});
