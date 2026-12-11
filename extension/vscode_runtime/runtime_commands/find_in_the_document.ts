// Finding and replacing across a document, apart from the page that draws it.
//
// The editor is a webview, and the find widget is the text editor's; nothing
// about Ctrl+F reaches in here. So the widget is ours, and this is what it asks:
// where the matches are, and what a cell says once one is replaced. Free of the
// DOM, so it can be unit tested without a page.

import type * as AuthorFileSession from "../author_file_session";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import type * as Storydoc from "authordoc/storydoc";
import * as Parser from "authordoc/storydoc/parser";
import type * as TextReferencesSynchronizer from "../representation_synchronizers/text_references_synchronizer";
import * as HighlightManager from "../highlights/highlight_manager";
import type * as RuntimeCommand from "./runtime_command";

export interface AuthorFileEditorFindQuery {
    text: string;
    matchCase: boolean;
    wholeWord: boolean;
    regex: boolean;
}

/**
 * What breaks a word, so that "whole word" here means what it means in the
 * editor next door rather than whatever `\b` happens to do.
 */
const SEPARATORS = "`~!@#$%^&*()-=+[{]}\\|;:'\",.<>/?";

export const FIND_IN_THE_DOCUMENT = "findInTheDocument";

export class FindInTheDocumentCommand implements RuntimeCommand.RuntimeCommand {
    constructor(private readonly query: AuthorFileEditorFindQuery) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): FindInTheDocumentCommand {
        const query = serialized.query as AuthorFileEditorFindQuery;
        const command = new FindInTheDocumentCommand(query);
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const findMatches = findMatchesIn(session.document, this.query);
        const highlightManager = session.getManager(
            HighlightManager.HighlightManager,
        );
        highlightManager?.setHighlights(FIND_IN_THE_DOCUMENT, findMatches);
    }
}

export const REPLACE_FIND_MATCHES = "replaceFindMatches";

export class ReplaceFindMatchesCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly query: AuthorFileEditorFindQuery,
        private readonly replacement: string,
        private readonly findMatches: TextReferencesSynchronizer.TextReference[],
    ) {}

    static deserialize(
        serialized: Record<string, unknown>,
    ): ReplaceFindMatchesCommand {
        const query = serialized.query as AuthorFileEditorFindQuery;
        const replacement = serialized.replacement as string;
        const findMatches =
            serialized.findMatches as TextReferencesSynchronizer.TextReference[];
        const command = new ReplaceFindMatchesCommand(
            query,
            replacement,
            findMatches,
        );
        return command;
    }

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        const findMatches = this.findMatches;
        const findMatchesFromTheLast = [...findMatches].reverse();
        session.modifyDocument((story) => {
            let storyReplaced = story;
            // Backwards, so that writing over one match does not move the next.
            for (const findMatch of findMatchesFromTheLast) {
                const cell = storyReplaced.cellWithId(findMatch.cellId);
                if (cell === undefined) {
                    continue;
                }
                const cellText = cell.serialize();
                const prose = Parser.deserializeSource(cellText);
                const proseReplaced = replacedIn(
                    prose,
                    findMatch.startCharacterOffsetInCell,
                    findMatch.endCharacterOffsetInCell,
                    findMatch.wordsInTheCell,
                    this.query,
                    this.replacement,
                );
                const proseReplacement =
                    CellTextChanged.CellTextChanged.fromTexts(
                        cell.uniqueId,
                        prose,
                        proseReplaced,
                    );
                storyReplaced = proseReplacement.apply(storyReplaced);
            }
            return storyReplaced;
        });
    }
}

/**
 * Whether the query is one that can be searched for.
 *
 * A half-typed regular expression is not an error to report — the author is
 * still typing it — but the box says so, the way it does in the editor.
 */
export function isUnderstood(query: AuthorFileEditorFindQuery): boolean {
    return query.text === "" || patternOf(query) !== null;
}

function findMatchesIn(
    document: Storydoc.Document,
    query: AuthorFileEditorFindQuery,
): TextReferencesSynchronizer.TextReference[] {
    const pattern = patternOf(query);
    if (!pattern) {
        return [];
    }
    const found: TextReferencesSynchronizer.TextReference[] = [];
    for (const cell of document.cells) {
        const cellText = cell.serialize();
        const prose = Parser.deserializeSource(cellText);
        const spans = spansIn(prose, pattern, query);
        for (const span of spans) {
            const wordsInTheCell = prose.slice(span.at, span.end);
            found.push({
                cellId: cell.uniqueId,
                startCharacterOffsetInCell: span.at,
                endCharacterOffsetInCell: span.end,
                wordsInTheCell,
                isVisible: true,
                payload: null,
            });
        }
    }
    return found;
}

function replacedIn(
    text: string,
    at: number,
    end: number,
    words: string,
    query: AuthorFileEditorFindQuery,
    replacement: string,
): string {
    if (text.slice(at, end) !== words) {
        return text;
    }
    const textBefore = text.slice(0, at);
    const replacementWritten = expanded(text, at, query, replacement);
    const textAfter = text.slice(end);
    return textBefore + replacementWritten + textAfter;
}

function patternOf(query: AuthorFileEditorFindQuery): RegExp | null {
    if (!query.text) {
        return null;
    }
    try {
        return new RegExp(
            query.regex
                ? query.text
                : query.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            query.matchCase ? "g" : "gi",
        );
    } catch {
        return null;
    }
}

function spansIn(
    text: string,
    pattern: RegExp,
    query: AuthorFileEditorFindQuery,
): { at: number; end: number }[] {
    const spans: { at: number; end: number }[] = [];
    pattern.lastIndex = 0;
    for (let found = pattern.exec(text); found; found = pattern.exec(text)) {
        // A pattern that can match nothing would otherwise sit on the same spot
        // for ever.
        if (found[0].length === 0) {
            pattern.lastIndex += 1;
            continue;
        }
        const at = found.index;
        const end = at + found[0].length;
        if (!query.wholeWord || isWholeWord(text, at, end)) {
            spans.push({ at, end });
        }
    }
    return spans;
}

/**
 * Whether neither end of the match is in the middle of a word.
 *
 * Only the ends that are word characters are asked about: a search for "-ish"
 * would otherwise be a whole word nowhere, since a dash is a break in a word
 * itself.
 */
function isWholeWord(text: string, at: number, end: number): boolean {
    if (isWordChar(text[at]) && at > 0 && isWordChar(text[at - 1])) {
        return false;
    }
    if (
        isWordChar(text[end - 1]) &&
        end < text.length &&
        isWordChar(text[end])
    ) {
        return false;
    }
    return true;
}

function isWordChar(character: string | undefined): boolean {
    return (
        character !== undefined &&
        !/\s/.test(character) &&
        !SEPARATORS.includes(character)
    );
}

/**
 * What goes in place of a match.
 *
 * Typed text goes in as it was typed — a replacement of "$5" is five dollars.
 * A regular expression is the one case where the author is writing a rule rather
 * than words, and there `$1` and `$&` mean what they mean everywhere else.
 */
function expanded(
    text: string,
    at: number,
    query: AuthorFileEditorFindQuery,
    replacement: string,
): string {
    const pattern = query.regex ? patternOf(query) : null;
    if (!pattern) {
        return replacement;
    }
    pattern.lastIndex = at;
    const found = pattern.exec(text);
    if (!found || found.index !== at) {
        return replacement;
    }
    return replacement.replace(/\$(\$|&|\d)/g, (whole, what: string) => {
        if (what === "$") {
            return "$";
        }
        if (what === "&") {
            return found[0];
        }
        return found[Number(what)] ?? whole;
    });
}
