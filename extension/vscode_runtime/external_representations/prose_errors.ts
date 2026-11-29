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
import type { ProseCheckError } from "../runtime_commands/check_prose";
import { SetProseErrorsWebviewCommand } from "../webview_commands/set_prose_errors";

export class ProseErrors implements DiffListener {
    private readonly proseErrors: ProseCheckError[] = [];

    constructor(private readonly panel: vscode.WebviewPanel) {}

    set(proseErrors: ProseCheckError[]): void {
        this.proseErrors.splice(0, this.proseErrors.length, ...proseErrors);
        this.send();
    }

    onDiff(baseline: Document, baselineDiff: AuthorDocDiff): void {
        const proseErrorsFollowingTheChanges =
            new ProseErrorsFollowingTheChanges(baseline, this.proseErrors);
        for (const change of baselineDiff.changes) {
            change.accept(proseErrorsFollowingTheChanges);
        }
        this.send();
    }

    private send(): void {
        const command = new SetProseErrorsWebviewCommand([...this.proseErrors]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

class ProseErrorsFollowingTheChanges implements AuthorDocChangeVisitor<void> {
    constructor(
        private readonly baseline: Document,
        private readonly proseErrors: ProseCheckError[],
    ) {}

    visitCellAdded(cellAdded: CellAdded): void {
        const markdownAfter = cellAdded.cell.source;
        for (const proseError of this.proseErrors) {
            if (proseError.cellId !== cellAdded.cell.uniqueId) {
                continue;
            }
            const wordsAtTheProseError = markdownAfter.slice(
                proseError.startCharacterOffsetInCell,
                proseError.endCharacterOffsetInCell,
            );
            proseError.isVisible =
                wordsAtTheProseError === proseError.wordsInTheCell;
        }
    }

    visitCellRemoved(cellRemoved: CellRemoved): void {
        for (const proseError of this.proseErrors) {
            if (proseError.cellId === cellRemoved.cell.uniqueId) {
                proseError.isVisible = false;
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
        for (const proseError of this.proseErrors) {
            if (proseError.cellId !== cellTextChanged.cellId) {
                continue;
            }
            const theChangeReachesTheProseError = rangeOverlaps(
                cellTextChanged.fromCharacter,
                endOfTheCell,
                proseError.startCharacterOffsetInCell,
                proseError.endCharacterOffsetInCell,
            );
            if (!theChangeReachesTheProseError) {
                continue;
            }
            const theChangeEndedBeforeTheProseError =
                theyDifferToCharacterBefore <=
                proseError.startCharacterOffsetInCell;
            if (theChangeEndedBeforeTheProseError && proseError.isVisible) {
                proseError.startCharacterOffsetInCell += charactersAdded;
                proseError.endCharacterOffsetInCell += charactersAdded;
            }
            const wordsAtTheProseError = markdownAfter.slice(
                proseError.startCharacterOffsetInCell,
                proseError.endCharacterOffsetInCell,
            );
            proseError.isVisible =
                wordsAtTheProseError === proseError.wordsInTheCell;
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
