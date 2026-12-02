import * as vscode from "vscode";

import { AuthorDocDiff } from "authordoc/diff";
import { Document } from "authordoc/storydoc";

export interface DocumentListener {
    onAttached(): void;
    onDocument(document: Document): void;
    onDetached(): void;
}

export interface DiffListener {
    onAttached(): void;
    onDiff(baseline: Document, baselineDiff: AuthorDocDiff): void;
    onDetached(): void;
}

export class AuthorFileSession implements vscode.CustomDocument {
    private readonly documentListeners: DocumentListener[] = [];
    private readonly diffListeners: DiffListener[] = [];
    private document: Document;

    constructor(
        readonly uri: vscode.Uri,
        document: Document,
    ) {
        this.document = document;
    }

    static fromText(uri: vscode.Uri, text: string): AuthorFileSession {
        const document = new Document(text, uri.fsPath);
        const session = new AuthorFileSession(uri, document);
        return session;
    }

    dispose(): void {}

    subscribeToDocument(listener: DocumentListener): vscode.Disposable {
        this.documentListeners.push(listener);
        listener.onAttached();
        listener.onDocument(this.document);
        const subscription = new vscode.Disposable(() => {
            const index = this.documentListeners.indexOf(listener);
            this.documentListeners.splice(index, 1);
            listener.onDetached();
        });
        return subscription;
    }

    subscribeToDiffs(listener: DiffListener): vscode.Disposable {
        this.diffListeners.push(listener);
        listener.onAttached();
        const subscription = new vscode.Disposable(() => {
            const index = this.diffListeners.indexOf(listener);
            this.diffListeners.splice(index, 1);
            listener.onDetached();
        });
        return subscription;
    }

    applyDiffFromWebview(suggestedDocumentDiff: AuthorDocDiff): void {
        if (suggestedDocumentDiff.empty()) {
            return;
        }
        const baseline = this.document;
        const suggestedDocument = applyEverySuggestion(baseline);
        // Every change comes as a diff between two consistent documents (an edit
        // made with `withCell` or `withCells`, its undo or redo, the file read
        // back), so applying it keeps the document consistent.
        const changedSuggestedDocument =
            suggestedDocumentDiff.applyTheDiff(suggestedDocument);
        const changedBaseline = decomposeIntoDocumentWithSuggestions(
            baseline,
            changedSuggestedDocument,
        );
        this.document = changedBaseline;
        const baselineDiff = AuthorDocDiff.diff(baseline, changedBaseline);
        this.notifyDocumentListeners(changedBaseline);
        this.notifyDiffListeners(baseline, baselineDiff);
    }

    modifyDocument(modification: (document: Document) => Document): void {
        const documentBefore = this.document;
        const modifiedDocument = modification(documentBefore);
        this.document = modifiedDocument;
        const diff = AuthorDocDiff.diff(documentBefore, modifiedDocument);
        this.notifyDocumentListeners(modifiedDocument);
        this.notifyDiffListeners(documentBefore, diff);
    }

    async save(destination: vscode.Uri): Promise<void> {
        const text = this.document.serialize();
        const bytes = new TextEncoder().encode(text);
        await vscode.workspace.fs.writeFile(destination, bytes);
    }

    private notifyDocumentListeners(document: Document): void {
        for (const listener of this.documentListeners) {
            listener.onDocument(document);
        }
    }

    private notifyDiffListeners(
        baseline: Document,
        baselineDiff: AuthorDocDiff,
    ): void {
        for (const listener of this.diffListeners) {
            listener.onDiff(baseline, baselineDiff);
        }
    }
}

export function applyEverySuggestion(document: Document): Document {
    let suggestedDocument = document;
    for (const suggestion of document.suggestions) {
        const diff = suggestion.diff();
        suggestedDocument = diff.applyTheDiff(suggestedDocument);
    }
    return suggestedDocument;
}

function decomposeIntoDocumentWithSuggestions(
    baseline: Document,
    suggestedDocument: Document,
): Document {
    const cells = suggestedDocument.cells.map((cell) => {
        const suggestion = baseline.suggestionFor(cell.uniqueId);
        const baselineCell = baseline.cellWithId(cell.uniqueId);
        if (suggestion === undefined || baselineCell === undefined) {
            return cell;
        }
        return baselineCell;
    });
    const suggestions = baseline.suggestions.flatMap((suggestion) => {
        const baselineCell = baseline.cellWithId(suggestion.cellId);
        const suggestedCell = suggestedDocument.cellWithId(suggestion.cellId);
        if (baselineCell === undefined || suggestedCell === undefined) {
            return [];
        }
        const baselineCellDocument = Document.fromCells([baselineCell]);
        const suggestedCellDocument = Document.fromCells([suggestedCell]);
        const diff = AuthorDocDiff.diff(
            baselineCellDocument,
            suggestedCellDocument,
        );
        const recoveredSuggestion = suggestion.withTheDiff(diff);
        return [recoveredSuggestion];
    });
    const document = Document.fromCells(cells, baseline.path, suggestions);
    return document;
}
