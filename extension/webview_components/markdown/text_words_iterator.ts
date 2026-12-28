const NON_WHITESPACE_RUN = /\S+/g;

const WORD_CHARACTER = /\w/;

export class TextWord {
    constructor(
        readonly text: string,
        readonly startCharacterOffset: number,
        readonly endCharacterOffset: number,
    ) {}
}

export class TextWordsIterator implements Iterable<TextWord> {
    constructor(private readonly text: string) {}

    *[Symbol.iterator](): Iterator<TextWord> {
        for (const match of this.text.matchAll(NON_WHITESPACE_RUN)) {
            const isWord = WORD_CHARACTER.test(match[0]);
            if (!isWord) {
                continue;
            }
            const end = match.index + match[0].length;
            const word = new TextWord(match[0], match.index, end);
            yield word;
        }
    }
}
