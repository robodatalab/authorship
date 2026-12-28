import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as TextReferencesManager from "../../../extension/vscode_runtime/webview_commands/text_references_manager";
import * as TextReferencesSynchronizer from "../../../extension/vscode_runtime/webview_commands/text_references_synchronizer";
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
            const textReferencesManager =
                new TextReferencesManager.TextReferencesManager(panel as never);
            session.registerManager(textReferencesManager);
            const textReferencesSynchronizer =
                new TextReferencesSynchronizer.TextReferencesSynchronizer();
            const subscription = session.subscribeToDiffs(
                textReferencesSynchronizer,
            );
            textReferencesManager.setTextReferences("checkProse", [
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
            const textReferencesManager =
                new TextReferencesManager.TextReferencesManager(panel as never);
            session.registerManager(textReferencesManager);
            const textReferencesSynchronizer =
                new TextReferencesSynchronizer.TextReferencesSynchronizer();
            const subscription = session.subscribeToDiffs(
                textReferencesSynchronizer,
            );
            textReferencesManager.setTextReferences("checkProse", [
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

    Vitest.it("hides a text reference once its cell is deleted", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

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
        const textReferencesManager =
            new TextReferencesManager.TextReferencesManager(panel as never);
        session.registerManager(textReferencesManager);
        const textReferencesSynchronizer =
            new TextReferencesSynchronizer.TextReferencesSynchronizer();
        const subscription = session.subscribeToDiffs(
            textReferencesSynchronizer,
        );
        textReferencesManager.setTextReferences("checkProse", [
            {
                cellId: "c1",
                startCharacterOffsetInCell: 12,
                endCharacterOffsetInCell: 16,
                wordsInTheCell: "door",
                isVisible: true,
                payload: null,
            },
        ]);
        const baseline = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const documentWithoutTheCell = new Storydoc.Document([]);
        const diff = Diff.AuthorDocDiff.diff(baseline, documentWithoutTheCell);

        session.applyDiffFromWebview(diff);
        subscription.dispose();

        const expectedCommand =
            new SetTextReferences.SetTextReferencesWebviewCommand({
                checkProse: [
                    {
                        cellId: "c1",
                        startCharacterOffsetInCell: 12,
                        endCharacterOffsetInCell: 16,
                        wordsInTheCell: "door",
                        isVisible: false,
                        payload: null,
                    },
                ],
            });
        Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
    });
});
