import * as Vitest from "vitest";

import * as HighlightManager from "../../../extension/vscode_runtime/webview_commands/highlight_manager";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";

Vitest.describe("HighlightManager", () => {
    Vitest.it("sends the highlights a command sets to the panel", () => {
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

        highlightManager.setHighlights("checkProse", [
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
        "keeps the highlights one command set when another command sets its own",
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
            const highlightManager = new HighlightManager.HighlightManager(
                panel as never,
            );

            highlightManager.setHighlights("checkProse", [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 7,
                    wordsInTheCell: "saw",
                    isVisible: true,
                    payload: null,
                },
            ]);
            highlightManager.setHighlights("findInTheDocument", [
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
