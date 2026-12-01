import type * as vscode from "vscode";

import type * as Cell from "authordoc/cells/cell";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import * as StorySections from "authordoc/story_sections";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as SetWordCounts from "../webview_commands/set_word_counts";

export class WordCounts implements AuthorFileEditorSession.DocumentListener {
    constructor(private readonly panel: vscode.WebviewPanel) {}

    onDocument(document: Storydoc.Document): void {
        const sections = StorySections.cellsBySection(document.cells);
        const wordsInEverySection = wordsInTheSections(sections);
        const wordsInTheDocument = wordsInTheCells(document.cells);
        const command = new SetWordCounts.SetWordCountsWebviewCommand(
            wordsInEverySection,
            wordsInTheDocument,
        );
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

function wordsInTheSections(
    sections: StorySections.CellsInASection<Cell.Cell>[],
): Record<string, number> {
    const wordsInEverySection: Record<string, number> = {};
    for (const section of sections) {
        if (StorySections.opensASection(section.cell.kind)) {
            const cellsInTheSection =
                StorySections.cellsWithinASection(section);
            const wordsInTheSection = wordsInTheCells(cellsInTheSection);
            wordsInEverySection[section.cell.uniqueId] = wordsInTheSection;
        }
        const wordsInTheSubsections = wordsInTheSections(section.within);
        Object.assign(wordsInEverySection, wordsInTheSubsections);
    }
    return wordsInEverySection;
}

function wordsInTheCells(cells: readonly Cell.Cell[]): number {
    const markdownCells = cells.filter(
        (cell) => cell.kind === MarkdownCell.MARKDOWN,
    );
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
