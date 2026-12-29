import type * as TextReference from "../../vscode_runtime/webview_commands/text_reference";
import type * as RenderedDocument from "./document/rendered_document";

const WORD_START = "(?<![\\p{L}\\p{N}_](?=[\\p{L}\\p{N}_]))";
const WORD_END = "(?!(?<=[\\p{L}\\p{N}_])[\\p{L}\\p{N}_])";
const NOTHING = /(?!)/gu;

export class RenderedFind {
    private readonly settings = {
        text: "",
        replacement: "",
        matchCase: false,
        wholeWord: false,
        regex: false,
    };

    constructor(private readonly document: RenderedDocument.RenderedDocument) {}

    get text(): string {
        return this.settings.text;
    }

    set text(text: string) {
        this.settings.text = text;
        this.document.sendChange();
    }

    get replacement(): string {
        return this.settings.replacement;
    }

    set replacement(replacement: string) {
        this.settings.replacement = replacement;
        this.document.sendChange();
    }

    get matchCase(): boolean {
        return this.settings.matchCase;
    }

    set matchCase(matchCase: boolean) {
        this.settings.matchCase = matchCase;
        this.document.sendChange();
    }

    get wholeWord(): boolean {
        return this.settings.wholeWord;
    }

    set wholeWord(wholeWord: boolean) {
        this.settings.wholeWord = wholeWord;
        this.document.sendChange();
    }

    get regex(): boolean {
        return this.settings.regex;
    }

    set regex(regex: boolean) {
        this.settings.regex = regex;
        this.document.sendChange();
    }

    get matches(): TextReference.TextReference[] {
        const pattern = this.pattern;
        const matches: TextReference.TextReference[] = [];
        for (const { uniqueId } of this.document.story.cells) {
            const text = this.document.textOf(uniqueId);
            for (const match of text.matchAll(pattern)) {
                const [wordsInTheCell] = match;
                matches.push({
                    cellId: uniqueId,
                    startCharacterOffsetInCell: match.index,
                    endCharacterOffsetInCell:
                        match.index + wordsInTheCell.length,
                    wordsInTheCell,
                    isVisible: true,
                    payload: null,
                });
            }
        }
        return matches;
    }

    replaceAll(): void {
        const { regex, replacement } = this.settings;
        const written = regex
            ? replacement
            : replacement.replaceAll("$", "$$$$");
        for (const { uniqueId } of this.document.story.cells) {
            const text = this.document.textOf(uniqueId);
            const replacedText = text.replace(this.pattern, written);
            this.document.setText(uniqueId, replacedText);
        }
        this.document.sendChange();
    }

    private get pattern(): RegExp {
        const { text, regex, wholeWord, matchCase } = this.settings;
        if (text === "") {
            return NOTHING;
        }
        const source = regex
            ? text
            : text.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
        const wholeSource = wholeWord
            ? `${WORD_START}(?:${source})${WORD_END}`
            : source;
        try {
            return new RegExp(wholeSource, matchCase ? "gu" : "giu");
        } catch {
            return NOTHING;
        }
    }
}
