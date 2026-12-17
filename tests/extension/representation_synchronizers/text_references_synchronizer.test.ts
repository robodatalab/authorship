import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as HighlightManager from "../../../extension/vscode_runtime/highlights/highlight_manager";
import * as TextReferencesSynchronizer from "../../../extension/vscode_runtime/representation_synchronizers/text_references_synchronizer";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";
import * as Vscode from "../vscode";

Vitest.describe("TextReferencesSynchronizer", () => {
    Vitest.it(
        "moves a text reference after a change to a document without suggestions",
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
                    postMessage: (message: string) => {
                        lastMessageSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                    },
                },
            };
            const highlightManager = new HighlightManager.HighlightManager(
                panel as never,
            );
            session.registerManager(highlightManager);
            const textReferencesSynchronizer =
                new TextReferencesSynchronizer.TextReferencesSynchronizer();
            const subscription = session.subscribeToDiffs(
                textReferencesSynchronizer,
            );
            highlightManager.setHighlights("checkProse", [
                {
                    cellId: "c2",
                    startCharacterOffsetInCell: 17,
                    endCharacterOffsetInCell: 18,
                    wordsInTheCell: ".",
                    isVisible: true,
                    payload: {
                        title: "grammar",
                        description: "The sentence ends too soon.",
                        command: null,
                    },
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
            subscription.dispose();

            const expectedCommand =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
                            cellId: "c2",
                            startCharacterOffsetInCell: 23,
                            endCharacterOffsetInCell: 24,
                            wordsInTheCell: ".",
                            isVisible: true,
                            payload: {
                                title: "grammar",
                                description: "The sentence ends too soon.",
                                command: null,
                            },
                        },
                    ],
                });
            Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
        },
    );

    Vitest.it(
        "moves a text reference after a change to a document with suggestions",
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
                    postMessage: (message: string) => {
                        lastMessageSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                    },
                },
            };
            const highlightManager = new HighlightManager.HighlightManager(
                panel as never,
            );
            session.registerManager(highlightManager);
            const textReferencesSynchronizer =
                new TextReferencesSynchronizer.TextReferencesSynchronizer();
            const subscription = session.subscribeToDiffs(
                textReferencesSynchronizer,
            );
            highlightManager.setHighlights("checkProse", [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 24,
                    endCharacterOffsetInCell: 25,
                    wordsInTheCell: ".",
                    isVisible: true,
                    payload: null,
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
            subscription.dispose();

            const expectedCommand =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 32,
                            endCharacterOffsetInCell: 33,
                            wordsInTheCell: ".",
                            isVisible: true,
                            payload: null,
                        },
                    ],
                });
            Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
        },
    );
});
