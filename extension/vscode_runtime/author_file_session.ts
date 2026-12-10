import * as vscode from "vscode";

import { AuthorDocDiff } from "authordoc/diff";
import * as PassagesSynchronizer from "authordoc/passages_synchronizer";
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
    private editedDocument: Document;

    constructor(
        readonly uri: vscode.Uri,
        document: Document,
    ) {
        this.editedDocument = document;
    }

    static fromText(uri: vscode.Uri, text: string): AuthorFileSession {
        const document = Document.deserialize(text, uri.fsPath);
        const session = new AuthorFileSession(uri, document);
        return session;
    }

    get document(): Document {
        const copy = this.editedDocument.clone();
        return copy;
    }

    dispose(): void {}

    subscribeToDocument(listener: DocumentListener): vscode.Disposable {
        this.documentListeners.push(listener);
        listener.onAttached();
        listener.onDocument(this.editedDocument);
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

    applyDiffFromWebview(documentDiff: AuthorDocDiff): void {
        if (documentDiff.isEmpty()) {
            return;
        }
        const baseline = this.editedDocument;
        // Every change comes as a diff between two consistent documents (an edit
        // made with `withCell` or `withCells`, its undo or redo, the file read
        // back), so applying it keeps the document consistent.
        const changedDocument = documentDiff.apply(baseline);
        this.editedDocument = changedDocument;
        this.notifyDocumentListeners(changedDocument);
        this.notifyDiffListeners(baseline, documentDiff);
    }

    modifyDocument(modification: (document: Document) => Document): void {
        const documentBefore = this.editedDocument;
        const documentToModify = documentBefore.clone();
        const modifiedDocument = modification(documentToModify);
        const synchronizedDocument =
            PassagesSynchronizer.withSynchronizedPassages(
                documentBefore,
                modifiedDocument,
            );
        this.editedDocument = synchronizedDocument;
        const diff = AuthorDocDiff.diff(documentBefore, synchronizedDocument);
        this.notifyDocumentListeners(synchronizedDocument);
        this.notifyDiffListeners(documentBefore, diff);
    }

    async modifyDocumentAsync(
        modification: (document: Document) => Promise<Document>,
    ): Promise<void> {
        const documentToModify = this.editedDocument.clone();
        const modifiedDocument = await modification(documentToModify);
        this.modifyDocument(() => modifiedDocument);
    }

    async save(destination: vscode.Uri): Promise<void> {
        const text = this.editedDocument.serialize();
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
