import type * as vscode from "vscode";

import type { Cell } from "authordoc/cells/cell";
import { MARKDOWN } from "authordoc/cells/markdown_cell";
import {
    cellsBySection,
    cellsWithinASection,
    opensASection,
    type CellsInASection,
} from "authordoc/story_sections";
import type { Document } from "authordoc/storydoc";
import type { DocumentListener } from "../author_file_editor_session";
import { SetWordCountsWebviewCommand } from "../webview_commands/set_word_counts";

export class WordCounts implements DocumentListener {
    constructor(private readonly panel: vscode.WebviewPanel) {}

    onDocument(document: Document): void {
        const sections = cellsBySection(document.cells);
        const wordsInEverySection = wordsInTheSections(sections);
        const wordsInTheDocument = wordsInTheCells(document.cells);
        const command = new SetWordCountsWebviewCommand(
            wordsInEverySection,
            wordsInTheDocument,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

function wordsInTheSections(
    sections: CellsInASection<Cell>[],
): Record<string, number> {
    const wordsInEverySection: Record<string, number> = {};
    for (const section of sections) {
        if (opensASection(section.cell.kind)) {
            const cellsInTheSection = cellsWithinASection(section);
            const wordsInTheSection = wordsInTheCells(cellsInTheSection);
            wordsInEverySection[section.cell.uniqueId] = wordsInTheSection;
        }
        const wordsInTheSubsections = wordsInTheSections(section.within);
        Object.assign(wordsInEverySection, wordsInTheSubsections);
    }
    return wordsInEverySection;
}

function wordsInTheCells(cells: readonly Cell[]): number {
    const markdownCells = cells.filter((cell) => cell.kind === MARKDOWN);
    const words = markdownCells.reduce((wordsSoFar, cell) => {
        const wordsInTheCell = numberOfWords(cell.source);
        return wordsSoFar + wordsInTheCell;
    }, 0);
    return words;
}

function numberOfWords(markdown: string): number {
    const pieces = markdown.split(/\s+/);
    const words = pieces.filter((piece) => /\w/.test(piece));
    return words.length;
}
