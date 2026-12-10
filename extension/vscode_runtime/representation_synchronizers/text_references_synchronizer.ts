import type * as vscode from "vscode";

import type * as AuthorDocChangeVisitor from "authordoc/diff/author_doc_change_visitor";
import type * as CellAdded from "authordoc/diff/changes/cell_added";
import type * as CellHeaderChanged from "authordoc/diff/changes/cell_header_changed";
import type * as CellRemoved from "authordoc/diff/changes/cell_removed";
import type * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import type * as CellsMoved from "authordoc/diff/changes/cells_moved";
import type * as Diff from "authordoc/diff";
import type * as Storydoc from "authordoc/storydoc";
import * as Parser from "authordoc/storydoc/parser";
import type * as AuthorFileSession from "../author_file_session";
import * as SetTextReferences from "../webview_commands/set_text_references";

export interface TextReferenceCommand {
    title: string;
    message: Record<string, unknown>;
}

export interface TextReferencePayload {
    title: string;
    description: string;
    command: TextReferenceCommand | null;
}

export interface TextReference {
    cellId: string;
    startCharacterOffsetInCell: number;
    endCharacterOffsetInCell: number;
    wordsInTheCell: string;
    isVisible: boolean;
    payload: TextReferencePayload | null;
}

export class TextReferencesSynchronizer
    implements AuthorFileSession.DiffListener
{
    private static instance: TextReferencesSynchronizer | null = null;
    private panel: vscode.WebviewPanel | null = null;
    private readonly textReferences = new Map<string, TextReference[]>();

    static getInstance(): TextReferencesSynchronizer {
        TextReferencesSynchronizer.instance ??= new TextReferencesSynchronizer();
        return TextReferencesSynchronizer.instance;
    }

    setPanel(panel: vscode.WebviewPanel): void {
        this.panel = panel;
    }

    setTextReferences(
        commandType: string,
        textReferences: TextReference[],
    ): void {
        this.textReferences.set(commandType, [...textReferences]);
        this.send();
    }

    onAttached(): void {}

    onDetached(): void {}

    onDiff(
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const allTextReferences = [...this.textReferences.values()].flat();
        const textReferenceOffsetUpdater = new TextReferenceOffsetUpdater(
            baseline,
            allTextReferences,
        );
        for (const change of baselineDiff.changes) {
            change.accept(textReferenceOffsetUpdater);
        }
        this.send();
    }

    private send(): void {
        const textReferences = Object.fromEntries(this.textReferences);
        const command = new SetTextReferences.SetTextReferencesWebviewCommand(
            textReferences,
        );
        const message = command.serialize();
        void this.panel?.webview.postMessage(message);
    }
}

class TextReferenceOffsetUpdater
    implements AuthorDocChangeVisitor.AuthorDocChangeVisitor<void>
{
    constructor(
        private readonly baseline: Storydoc.Document,
        private readonly textReferences: TextReference[],
    ) {}

    visitCellAdded(cellAdded: CellAdded.CellAdded): void {
        const cellTextAfter = cellAdded.cell.serialize();
        const markdownAfter = Parser.deserializeSource(cellTextAfter);
        for (const textReference of this.textReferences) {
            if (textReference.cellId !== cellAdded.cell.uniqueId) {
                continue;
            }
            const wordsAtTheTextReference = markdownAfter.slice(
                textReference.startCharacterOffsetInCell,
                textReference.endCharacterOffsetInCell,
            );
            textReference.isVisible =
                wordsAtTheTextReference === textReference.wordsInTheCell;
        }
    }

    visitCellRemoved(cellRemoved: CellRemoved.CellRemoved): void {
        for (const textReference of this.textReferences) {
            if (textReference.cellId === cellRemoved.cell.uniqueId) {
                textReference.isVisible = false;
            }
        }
    }

    visitCellsMoved(_cellsMoved: CellsMoved.CellsMoved): void {}

    visitCellHeaderChanged(
        _cellHeaderChanged: CellHeaderChanged.CellHeaderChanged,
    ): void {}

    visitCellTextChanged(
        cellTextChanged: CellTextChanged.CellTextChanged,
    ): void {
        const cellBefore = this.baseline.cellWithId(cellTextChanged.cellId);
        const cellTextBefore = cellBefore?.serialize() ?? "";
        const markdownBefore = Parser.deserializeSource(cellTextBefore);
        const markdownAfter = cellTextChanged.textAfter(markdownBefore);
        const endOfTheChange =
            cellTextChanged.fromCharacter + cellTextChanged.textRemoved.length;
        const charactersAdded =
            cellTextChanged.textWritten.length -
            cellTextChanged.textRemoved.length;
        const endOfTheCell = Math.max(
            markdownBefore.length,
            markdownAfter.length,
        );
        for (const textReference of this.textReferences) {
            if (textReference.cellId !== cellTextChanged.cellId) {
                continue;
            }
            const changeOverlapsTheTextReference = rangeOverlaps(
                cellTextChanged.fromCharacter,
                endOfTheCell,
                textReference.startCharacterOffsetInCell,
                textReference.endCharacterOffsetInCell,
            );
            if (!changeOverlapsTheTextReference) {
                continue;
            }
            const changeEndsBeforeTheTextReference =
                endOfTheChange <= textReference.startCharacterOffsetInCell;
            if (changeEndsBeforeTheTextReference && textReference.isVisible) {
                textReference.startCharacterOffsetInCell += charactersAdded;
                textReference.endCharacterOffsetInCell += charactersAdded;
            }
            const wordsAtTheTextReference = markdownAfter.slice(
                textReference.startCharacterOffsetInCell,
                textReference.endCharacterOffsetInCell,
            );
            textReference.isVisible =
                wordsAtTheTextReference === textReference.wordsInTheCell;
        }
    }
}

function rangeOverlaps(
    startOfTheFirst: number,
    endOfTheFirst: number,
    startOfTheSecond: number,
    endOfTheSecond: number,
): boolean {
    return endOfTheFirst > startOfTheSecond && startOfTheFirst < endOfTheSecond;
}
