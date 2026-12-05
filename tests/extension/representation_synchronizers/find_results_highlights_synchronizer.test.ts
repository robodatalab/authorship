import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as FindResultsHighlightsSynchronizer from "../../../extension/vscode_runtime/representation_synchronizers/find_results_highlights_synchronizer";
import * as Vscode from "../vscode";

Vitest.describe("FindResultsHighlightsSynchronizer", () => {
    Vitest.it(
        "moves a find match after a change to a document without suggestions",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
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
            const findHighlightsSynchronizer =
                new FindResultsHighlightsSynchronizer.FindResultsHighlightsSynchronizer(
                    panel as never,
                );
            session.subscribeToDiffs(findHighlightsSynchronizer);
            findHighlightsSynchronizer.set([
                {
                    cellId: "c2",
                    startCharacterOffsetInCell: 17,
                    endCharacterOffsetInCell: 18,
                    wordsInTheCell: ".",
                    isVisible: true,
                },
            ]);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setFindMatches",
                findMatches: [
                    {
                        cellId: "c2",
                        startCharacterOffsetInCell: 23,
                        endCharacterOffsetInCell: 24,
                        wordsInTheCell: ".",
                        isVisible: true,
                    },
                ],
            });
        },
    );

    Vitest.it(
        "moves a find match after a change to a document with suggestions",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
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
            const findHighlightsSynchronizer =
                new FindResultsHighlightsSynchronizer.FindResultsHighlightsSynchronizer(
                    panel as never,
                );
            session.subscribeToDiffs(findHighlightsSynchronizer);
            findHighlightsSynchronizer.set([
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 24,
                    endCharacterOffsetInCell: 25,
                    wordsInTheCell: ".",
                    isVisible: true,
                },
            ]);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.fromTexts(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setFindMatches",
                findMatches: [
                    {
                        cellId: "c1",
                        startCharacterOffsetInCell: 32,
                        endCharacterOffsetInCell: 33,
                        wordsInTheCell: ".",
                        isVisible: true,
                    },
                ],
            });
        },
    );
});
