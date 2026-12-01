import type * as vscode from "vscode";

import type { AuthorDocChangeVisitor } from "authordoc/author_doc_change_visitor";
import type { CellAdded } from "authordoc/changes/cell_added";
import type { CellHeaderChanged } from "authordoc/changes/cell_header_changed";
import type { CellRemoved } from "authordoc/changes/cell_removed";
import type { CellSuggestionChanged } from "authordoc/changes/cell_suggestion_changed";
import type { CellTextChanged } from "authordoc/changes/cell_text_changed";
import type { CellsMoved } from "authordoc/changes/cells_moved";
import type { AuthorDocDiff } from "authordoc/diff";
import type { Document } from "authordoc/storydoc";
import type { DiffListener } from "../author_file_editor_session";
import type { AuthorFileEditorFindMatch } from "../runtime_commands/find_in_the_document";
import { SetFindMatchesWebviewCommand } from "../webview_commands/set_find_matches";

export class FindMatchesSynchronizer implements DiffListener {
    private readonly findMatches: AuthorFileEditorFindMatch[] = [];

    constructor(private readonly panel: vscode.WebviewPanel) {}

    set(findMatches: AuthorFileEditorFindMatch[]): void {
        this.findMatches.splice(0, this.findMatches.length, ...findMatches);
        this.send();
    }

    onDiff(baseline: Document, baselineDiff: AuthorDocDiff): void {
        const findMatchesFollowingTheChanges =
            new FindMatchesFollowingTheChanges(baseline, this.findMatches);
        for (const change of baselineDiff.changes) {
            change.accept(findMatchesFollowingTheChanges);
        }
        this.send();
    }

    private send(): void {
        const command = new SetFindMatchesWebviewCommand([...this.findMatches]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

class FindMatchesFollowingTheChanges implements AuthorDocChangeVisitor<void> {
    constructor(
        private readonly baseline: Document,
        private readonly findMatches: AuthorFileEditorFindMatch[],
    ) {}

    visitCellAdded(cellAdded: CellAdded): void {
        const markdownAfter = cellAdded.cell.source;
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

    visitCellRemoved(cellRemoved: CellRemoved): void {
        for (const findMatch of this.findMatches) {
            if (findMatch.cellId === cellRemoved.cell.uniqueId) {
                findMatch.isVisible = false;
            }
        }
    }

    visitCellsMoved(_cellsMoved: CellsMoved): void {}

    visitCellHeaderChanged(_cellHeaderChanged: CellHeaderChanged): void {}

    visitCellSuggestionChanged(
        _cellSuggestionChanged: CellSuggestionChanged,
    ): void {}

    visitCellTextChanged(cellTextChanged: CellTextChanged): void {
        const cellBefore = this.baseline.cellWithId(cellTextChanged.cellId);
        const markdownBefore = cellBefore?.source ?? "";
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
