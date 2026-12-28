import * as Vitest from "vitest";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as HighlightManager from "../../../extension/highlights/highlight_manager";
import * as TextReferencesSynchronizer from "../../../extension/highlights/text_references_synchronizer";

Vitest.describe("TextReferencesSynchronizer", () => {
    Vitest.it("moves a highlight with the text before it", () => {
        const highlightsHandedOver: unknown[] = [];
        const highlightManager = new HighlightManager.HighlightManager(
            (highlights) => highlightsHandedOver.push(highlights),
        );
        highlightManager.setHighlights("spelling", [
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
        const diff = new Diff.AuthorDocDiff([
            Diff.CellTextChanged.fromTexts(
                "c1",
                "She saw the door.",
                "Then she saw the door.",
            ),
        ]);

        new TextReferencesSynchronizer.TextReferencesSynchronizer().onDiff(
            { getManager: () => highlightManager },
            baseline,
            diff,
        );

        Vitest.expect(highlightsHandedOver.at(-1)).toEqual({
            spelling: [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 17,
                    endCharacterOffsetInCell: 21,
                    wordsInTheCell: "door",
                    isVisible: true,
                    payload: null,
                },
            ],
        });
    });

    Vitest.it("hides a highlight once its cell is deleted", () => {
        const highlightsHandedOver: unknown[] = [];
        const highlightManager = new HighlightManager.HighlightManager(
            (highlights) => highlightsHandedOver.push(highlights),
        );
        highlightManager.setHighlights("spelling", [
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

        new TextReferencesSynchronizer.TextReferencesSynchronizer().onDiff(
            { getManager: () => highlightManager },
            baseline,
            diff,
        );

        Vitest.expect(highlightsHandedOver.at(-1)).toEqual({
            spelling: [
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
    });
});
