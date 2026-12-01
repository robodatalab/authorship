import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as ProseErrors from "../../../extension/vscode_runtime/representation_synchronizers/prose_errors_synchronizer";
import * as Vscode from "../vscode";

Vitest.describe("ProseErrors", () => {
    Vitest.it(
        "moves a prose error after a change to a document without suggestions",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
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
            const proseErrors = new ProseErrors.ProseErrors(panel as never);
            session.subscribeToDiffs(proseErrors);
            proseErrors.set([
                {
                    cellId: "c2",
                    startCharacterOffsetInCell: 17,
                    endCharacterOffsetInCell: 18,
                    wordsInTheCell: ".",
                    isVisible: true,
                    ruleThatFoundTheError: "punctuation",
                    isAnErrorOf: "grammar",
                    reasonForError: "The sentence ends too soon.",
                    correctVersion: "",
                },
            ]);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setProseErrors",
                proseErrors: [
                    {
                        cellId: "c2",
                        startCharacterOffsetInCell: 23,
                        endCharacterOffsetInCell: 24,
                        wordsInTheCell: ".",
                        isVisible: true,
                        ruleThatFoundTheError: "punctuation",
                        isAnErrorOf: "grammar",
                        reasonForError: "The sentence ends too soon.",
                        correctVersion: "",
                    },
                ],
            });
        },
    );

    Vitest.it(
        "moves a prose error after a change to a document with suggestions",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                    Vscode.Uri.file("/stories/the_door.author") as never,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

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
            const proseErrors = new ProseErrors.ProseErrors(panel as never);
            session.subscribeToDiffs(proseErrors);
            proseErrors.set([
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 24,
                    endCharacterOffsetInCell: 25,
                    wordsInTheCell: ".",
                    isVisible: true,
                    ruleThatFoundTheError: "punctuation",
                    isAnErrorOf: "grammar",
                    reasonForError: "The sentence ends too soon.",
                    correctVersion: "",
                },
            ]);
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(lastMessageSent).toEqual({
                type: "setProseErrors",
                proseErrors: [
                    {
                        cellId: "c1",
                        startCharacterOffsetInCell: 32,
                        endCharacterOffsetInCell: 33,
                        wordsInTheCell: ".",
                        isVisible: true,
                        ruleThatFoundTheError: "punctuation",
                        isAnErrorOf: "grammar",
                        reasonForError: "The sentence ends too soon.",
                        correctVersion: "",
                    },
                ],
            });
        },
    );
});
