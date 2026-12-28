import * as Vitest from "vitest";

import * as TextWordsIterator from "../../../../extension/webview_components/markdown/text_words_iterator";

Vitest.describe("TextWordsIterator", () => {
    Vitest.it(
        "gives every run of characters between spaces that holds a letter or a digit, with where it starts and ends",
        () => {
            const wordsIterator = new TextWordsIterator.TextWordsIterator(
                "She saw **the** door — at last.",
            );

            const words = Array.from(wordsIterator);

            Vitest.expect(words).toStrictEqual([
                new TextWordsIterator.TextWord("She", 0, 3),
                new TextWordsIterator.TextWord("saw", 4, 7),
                new TextWordsIterator.TextWord("**the**", 8, 15),
                new TextWordsIterator.TextWord("door", 16, 20),
                new TextWordsIterator.TextWord("at", 23, 25),
                new TextWordsIterator.TextWord("last.", 26, 31),
            ]);
        },
    );
});
