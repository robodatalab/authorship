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
import type * as CheckProse from "../runtime_commands/check_prose";
import * as SetProseErrors from "../webview_commands/set_prose_errors";

export class ProseErrors implements AuthorFileSession.DiffListener {
    private readonly proseErrors: CheckProse.ProseCheckError[] = [];

    constructor(private readonly panel: vscode.WebviewPanel) {}

    onAttached(): void {}

    onDetached(): void {}

    set(proseErrors: CheckProse.ProseCheckError[]): void {
        this.proseErrors.splice(0, this.proseErrors.length, ...proseErrors);
        this.send();
    }

    onDiff(
        baseline: Storydoc.Document,
        baselineDiff: Diff.AuthorDocDiff,
    ): void {
        const proseErrorsFollowingTheChanges =
            new ProseErrorsFollowingTheChanges(baseline, this.proseErrors);
        for (const change of baselineDiff.changes) {
            change.accept(proseErrorsFollowingTheChanges);
        }
        this.send();
    }

    private send(): void {
        const command = new SetProseErrors.SetProseErrorsWebviewCommand([
            ...this.proseErrors,
        ]);
        const message = command.serialize();
        void this.panel.webview.postMessage(message);
    }
}

class ProseErrorsFollowingTheChanges implements AuthorDocChangeVisitor.AuthorDocChangeVisitor<void> {
    constructor(
        private readonly baseline: Storydoc.Document,
        private readonly proseErrors: CheckProse.ProseCheckError[],
    ) {}

    visitCellAdded(cellAdded: CellAdded.CellAdded): void {
        const cellTextAfter = cellAdded.cell.serialize();
        const markdownAfter = Parser.deserializeSource(cellTextAfter);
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

    visitCellRemoved(cellRemoved: CellRemoved.CellRemoved): void {
        for (const proseError of this.proseErrors) {
            if (proseError.cellId === cellRemoved.cell.uniqueId) {
                proseError.isVisible = false;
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
