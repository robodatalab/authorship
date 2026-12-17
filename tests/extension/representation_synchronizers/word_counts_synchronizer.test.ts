import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as WordCounts from "../../../extension/vscode_runtime/representation_synchronizers/word_counts_synchronizer";
import * as SetWordCounts from "../../../extension/vscode_runtime/webview_commands/set_word_counts";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";
import * as Vscode from "../vscode";

Vitest.describe("WordCounts", () => {
    Vitest.it(
        "counts the words of every section and of the whole document",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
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
                    postMessage: (message: string) => {
                        lastMessageSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                    },
                },
            };
            const wordCounts = new WordCounts.WordCounts(panel as never);

            session.subscribeToDocument(wordCounts);

            const expectedCommand =
                new SetWordCounts.SetWordCountsWebviewCommand(
                    { p1: 10, c1: 9, c2: 1, p2: 2, c3: 2 },
                    12,
                );
            Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
        },
    );

    Vitest.it("leaves out every kind of cell but markdown", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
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
                postMessage: (message: string) => {
                    lastMessageSent =
                        WebviewCommand.deserializeWebviewCommand(message);
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);

        session.subscribeToDocument(wordCounts);

        const expectedCommand = new SetWordCounts.SetWordCountsWebviewCommand(
            { c1: 4 },
            4,
        );
        Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
    });

    Vitest.it(
        "counts the words of a story nobody divided into sections",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
            let lastMessageSent: unknown;
            const panel = {
                webview: {
                    postMessage: (message: string) => {
                        lastMessageSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                    },
                },
            };
            const wordCounts = new WordCounts.WordCounts(panel as never);

            session.subscribeToDocument(wordCounts);

            const expectedCommand =
                new SetWordCounts.SetWordCountsWebviewCommand({}, 4);
            Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
        },
    );

    Vitest.it("counts again once the author has written more", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.
`,
        );
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: string) => {
                    lastMessageSent =
                        WebviewCommand.deserializeWebviewCommand(message);
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);
        const diff = new Diff.AuthorDocDiff([
            CellTextChanged.CellTextChanged.fromTexts(
                "m1",
                "She saw the door.",
                "She saw the door open.",
            ),
        ]);

        session.applyDiffFromWebview(diff);

        const expectedCommand = new SetWordCounts.SetWordCountsWebviewCommand(
            { c1: 5 },
            5,
        );
        Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
    });

    Vitest.it("forgets a section the author has deleted", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.
`,
        );
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: string) => {
                    lastMessageSent =
                        WebviewCommand.deserializeWebviewCommand(message);
                },
            },
        };
        const wordCounts = new WordCounts.WordCounts(panel as never);
        session.subscribeToDocument(wordCounts);

        session.modifyDocument(() => {
            const documentWithoutTheChapter = Storydoc.Document.deserialize(
                `<!-- cell: markdown id="m1" -->

She saw the door.
`,
            );
            return documentWithoutTheChapter;
        });

        const expectedCommand = new SetWordCounts.SetWordCountsWebviewCommand(
            {},
            4,
        );
        Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
    });
});
