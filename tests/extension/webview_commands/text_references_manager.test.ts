import * as Vitest from "vitest";

import * as TextReferencesManager from "../../../extension/vscode_runtime/webview_commands/text_references_manager";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";

Vitest.describe("TextReferencesManager", () => {
    Vitest.it("sends the text references a command sets to the panel", () => {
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

        textReferencesManager.setTextReferences("checkProse", [
            {
                cellId: "c1",
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 7,
                wordsInTheCell: "saw",
                isVisible: true,
                payload: null,
            },
        ]);

        const expectedCommand =
            new SetTextReferences.SetTextReferencesWebviewCommand({
                checkProse: [
                    {
                        cellId: "c1",
                        startCharacterOffsetInCell: 4,
                        endCharacterOffsetInCell: 7,
                        wordsInTheCell: "saw",
                        isVisible: true,
                        payload: null,
                    },
                ],
            });
        Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
    });

    Vitest.it(
        "keeps the text references one command set when another command sets its own",
        () => {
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

            textReferencesManager.setTextReferences("checkProse", [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 7,
                    wordsInTheCell: "saw",
                    isVisible: true,
                    payload: null,
                },
            ]);
            textReferencesManager.setTextReferences("findInTheDocument", [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 12,
                    endCharacterOffsetInCell: 16,
                    wordsInTheCell: "door",
                    isVisible: true,
                    payload: null,
                },
            ]);

            const expectedCommand =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "saw",
                            isVisible: true,
                            payload: null,
                        },
                    ],
                    findInTheDocument: [
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 12,
                            endCharacterOffsetInCell: 16,
                            wordsInTheCell: "door",
                            isVisible: true,
                            payload: null,
                        },
                    ],
                });
            Vitest.expect(lastMessageSent).toStrictEqual(expectedCommand);
        },
    );
});
