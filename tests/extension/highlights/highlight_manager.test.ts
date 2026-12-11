import * as Vitest from "vitest";

import * as HighlightManager from "../../../extension/vscode_runtime/highlights/highlight_manager";

Vitest.describe("HighlightManager", () => {
    Vitest.it("sends the highlights a command sets to the panel", () => {
        let lastMessageSent: unknown;
        const panel = {
            webview: {
                postMessage: (message: unknown) => {
                    lastMessageSent = message;
                },
            },
        };
        const highlightManager =
            HighlightManager.HighlightManager.getInstance();
        highlightManager.setPanel(panel as never);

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

        Vitest.expect(lastMessageSent).toEqual({
            type: "setTextReferences",
            textReferences: {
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
            },
        });
    });

    Vitest.it(
        "keeps the highlights one command set when another command sets its own",
        () => {
            let lastMessageSent: unknown;
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        lastMessageSent = message;
                    },
                },
            };
            const highlightManager =
                HighlightManager.HighlightManager.getInstance();
            highlightManager.setPanel(panel as never);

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

            Vitest.expect(lastMessageSent).toEqual({
                type: "setTextReferences",
                textReferences: {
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
                },
            });
        },
    );
});
