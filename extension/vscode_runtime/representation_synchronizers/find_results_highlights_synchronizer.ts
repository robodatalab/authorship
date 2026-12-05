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
import type * as FindInTheDocument from "../runtime_commands/find_in_the_document";
import * as SetFindMatches from "../webview_commands/set_find_matches";

export class FindResultsHighlightsSynchronizer
    implements AuthorFileSession.DiffListener
{
    private readonly findMatches: FindInTheDocument.AuthorFileEditorFindMatch[] =
        [];

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    set(findMatches: FindInTheDocument.AuthorFileEditorFindMatch[]): void {
        this.findMatches.splice(0, this.findMatches.length, ...findMatches);
        this.send();
    }

    onDiff(
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const findMatchesFollowingTheChanges =
            new FindMatchesFollowingTheChanges(baseline, this.findMatches);
        for (const change of baselineDiff.changes) {
            change.accept(findMatchesFollowingTheChanges);
        }
        this.send();
    }

    private send(): void {
        const command = new SetFindMatches.SetFindMatchesWebviewCommand([
            ...this.findMatches,
        ]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

class FindMatchesFollowingTheChanges implements AuthorDocChangeVisitor.AuthorDocChangeVisitor<void> {
    constructor(
        private readonly baseline: Storydoc.Document,
        private readonly findMatches: FindInTheDocument.AuthorFileEditorFindMatch[],
    ) {}

    visitCellAdded(cellAdded: CellAdded.CellAdded): void {
        const cellTextAfter = cellAdded.cell.serialize();
        const markdownAfter = Parser.deserializeSource(cellTextAfter);
        for (const findMatch of this.findMatches) {
            if (findMatch.cellId !== cellAdded.cell.uniqueId) {
                continue;
            }
            const wordsAtTheFindMatch = markdownAfter.slice(
                findMatch.startCharacterOffsetInCell,
                findMatch.endCharacterOffsetInCell,
            );
            findMatch.isVisible =
                wordsAtTheFindMatch === findMatch.wordsInTheCell;
        }
    }

    visitCellRemoved(cellRemoved: CellRemoved.CellRemoved): void {
        for (const findMatch of this.findMatches) {
            if (findMatch.cellId === cellRemoved.cell.uniqueId) {
                findMatch.isVisible = false;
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
        const theyDifferToCharacterBefore =
            cellTextChanged.fromCharacter + cellTextChanged.textRemoved.length;
        const charactersAdded =
            cellTextChanged.textWritten.length -
            cellTextChanged.textRemoved.length;
        const endOfTheCell = Math.max(
            markdownBefore.length,
            markdownAfter.length,
        );
        for (const findMatch of this.findMatches) {
            if (findMatch.cellId !== cellTextChanged.cellId) {
                continue;
            }
            const theChangeReachesTheFindMatch = rangeOverlaps(
                cellTextChanged.fromCharacter,
                endOfTheCell,
                findMatch.startCharacterOffsetInCell,
                findMatch.endCharacterOffsetInCell,
            );
            if (!theChangeReachesTheFindMatch) {
                continue;
            }
            const theChangeEndedBeforeTheFindMatch =
                theyDifferToCharacterBefore <=
                findMatch.startCharacterOffsetInCell;
            if (theChangeEndedBeforeTheFindMatch && findMatch.isVisible) {
                findMatch.startCharacterOffsetInCell += charactersAdded;
                findMatch.endCharacterOffsetInCell += charactersAdded;
            }
            const wordsAtTheFindMatch = markdownAfter.slice(
                findMatch.startCharacterOffsetInCell,
                findMatch.endCharacterOffsetInCell,
            );
            findMatch.isVisible =
                wordsAtTheFindMatch === findMatch.wordsInTheCell;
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
