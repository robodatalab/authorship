import type * as vscode from "vscode";

import type * as Cell from "authordoc/storydoc/cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as StorySections from "authordoc/story_sections";
import type * as Storydoc from "authordoc/storydoc";
import * as Parser from "authordoc/storydoc/parser";
import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as SetWordCounts from "./set_word_counts";
import * as CommandSerialization from "../../messaging/command_serialization";

export class WordCounts implements AuthorFileSession.DocumentListener {
    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    onDocument(
        session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        const sections = StorySections.cellsBySection(document.cells);
        const wordsInEverySection = wordsInTheSections(sections);
        const wordsInTheDocument = wordsInTheCells(document.cells);
        const command = new SetWordCounts.SetWordCountsWebviewCommand(
            wordsInEverySection,
            wordsInTheDocument,
        );
        const message = CommandSerialization.serializeCommand(command);
        void this.panel.webview.postMessage(message);
    }
}

function wordsInTheSections(
    sections: StorySections.Section<Cell.Cell>[],
): Record<string, number> {
    const wordsInEverySection: Record<string, number> = {};
    for (const section of sections) {
        const cellText = section.cell.serialize();
        const cellKind = Parser.deserializeKind(cellText);
        if (StorySections.isSectionStart(cellKind)) {
            const cellsInTheSection = StorySections.sectionCells(section);
            const wordsInTheSection = wordsInTheCells(cellsInTheSection);
            wordsInEverySection[section.cell.uniqueId] = wordsInTheSection;
        }
        const wordsInTheSubsections = wordsInTheSections(section.subsections);
        Object.assign(wordsInEverySection, wordsInTheSubsections);
    }
    return wordsInEverySection;
}

function wordsInTheCells(cells: readonly Cell.Cell[]): number {
    const markdownCells = cells.filter(
        (cell) => cell instanceof MarkdownCell.MarkdownCell,
    );
    const words = markdownCells.reduce((wordsSoFar, cell) => {
        const wordsInTheCell = numberOfWords(cell.markdownText);
        return wordsSoFar + wordsInTheCell;
    }, 0);
    return words;
}

function numberOfWords(markdown: string): number {
    const pieces = markdown.split(/\s+/);
    const words = pieces.filter((piece) => /\w/.test(piece));
    return words.length;
}
