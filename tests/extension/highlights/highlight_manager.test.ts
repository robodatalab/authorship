import * as Vitest from "vitest";

import * as HighlightManager from "../../../extension/highlights/highlight_manager";
import type * as TextReference from "../../../extension/highlights/text_reference";

Vitest.describe("HighlightManager", () => {
    Vitest.it("hands over the highlights a command sets", () => {
        const highlightsHandedOver: unknown[] = [];
        const highlightManager = new HighlightManager.HighlightManager(
            (highlights) => highlightsHandedOver.push(highlights),
        );
        const saw: TextReference.TextReference = {
            cellId: "c1",
            startCharacterOffsetInCell: 4,
            endCharacterOffsetInCell: 7,
            wordsInTheCell: "saw",
            isVisible: true,
            payload: null,
        };

        highlightManager.setHighlights("spelling", [saw]);

        Vitest.expect(highlightsHandedOver).toEqual([{ spelling: [saw] }]);
    });

    Vitest.it(
        "keeps the highlights one command set when another command sets its own",
        () => {
            const highlightsHandedOver: unknown[] = [];
            const highlightManager = new HighlightManager.HighlightManager(
                (highlights) => highlightsHandedOver.push(highlights),
            );
            const saw: TextReference.TextReference = {
                cellId: "c1",
                startCharacterOffsetInCell: 4,
                endCharacterOffsetInCell: 7,
                wordsInTheCell: "saw",
                isVisible: true,
                payload: null,
            };
            const door: TextReference.TextReference = {
                cellId: "c1",
                startCharacterOffsetInCell: 12,
                endCharacterOffsetInCell: 16,
                wordsInTheCell: "door",
                isVisible: true,
                payload: null,
            };

            highlightManager.setHighlights("spelling", [saw]);
            highlightManager.setHighlights("search", [door]);

            Vitest.expect(highlightsHandedOver).toEqual([
                { spelling: [saw] },
                { spelling: [saw], search: [door] },
            ]);
        },
    );
});
