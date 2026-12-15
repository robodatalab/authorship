import * as vscode from "vscode";

import { AuthorDocDiff } from "authordoc/diff";
import * as PassagesSynchronizer from "authordoc/passages_synchronizer";
import { Document } from "authordoc/storydoc";

export interface DocumentListener {
    // CHANGE 8: listeners get the session they are attached to and detached from
    onAttached(session: AuthorFileSession): void;
    onDocument(session: AuthorFileSession, document: Document): void;
    // CHANGE 8: listeners get the session they are attached to and detached from
    onDetached(session: AuthorFileSession): void;
}

export interface DiffListener {
    // CHANGE 8: listeners get the session they are attached to and detached from
    onAttached(session: AuthorFileSession): void;
    onDiff(
        session: AuthorFileSession,
        baseline: Document,
        baselineDiff: AuthorDocDiff,
    ): void;
    // CHANGE 8: listeners get the session they are attached to and detached from
    onDetached(session: AuthorFileSession): void;
}

export interface ContentManager {
    onAttached(session: AuthorFileSession): void;
    onDetached(session: AuthorFileSession): void;
}

export class AuthorFileSession implements vscode.CustomDocument {
    private readonly documentListeners: DocumentListener[] = [];
    private readonly diffListeners: DiffListener[] = [];
    private readonly managers: ContentManager[] = [];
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

    // CHANGE 9: the managers still registered are detached when the session ends
    dispose(): void {
        const managersRegistered = this.managers.splice(0);
        for (const manager of managersRegistered) {
            manager.onDetached(this);
        }
    }

    subscribeToDocument(listener: DocumentListener): vscode.Disposable {
        this.documentListeners.push(listener);
        listener.onAttached(this);
        listener.onDocument(this, this.editedDocument);
        const subscription = new vscode.Disposable(() => {
            const index = this.documentListeners.indexOf(listener);
            this.documentListeners.splice(index, 1);
            listener.onDetached(this);
        });
        return subscription;
    }

    subscribeToDiffs(listener: DiffListener): vscode.Disposable {
        this.diffListeners.push(listener);
        listener.onAttached(this);
        const subscription = new vscode.Disposable(() => {
            const index = this.diffListeners.indexOf(listener);
            this.diffListeners.splice(index, 1);
            listener.onDetached(this);
        });
        return subscription;
    }

    // CHANGE 9: a manager is told when it is registered with a session and when it is unregistered
    registerManager(manager: ContentManager): vscode.Disposable {
        this.managers.push(manager);
        manager.onAttached(this);
        const registration = new vscode.Disposable(() => {
            const index = this.managers.indexOf(manager);
            if (index === -1) {
                return;
            }
            this.managers.splice(index, 1);
            manager.onDetached(this);
        });
        return registration;
    }

    getManager<Manager extends ContentManager>(
        managerType: abstract new (...args: never[]) => Manager,
    ): Manager | null {
        const foundManager =
            this.managers.find(
                (manager): manager is Manager => manager instanceof managerType,
            ) ?? null;
        return foundManager;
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
        const listeners = [...this.documentListeners];
        for (const listener of listeners) {
            listener.onDocument(this, document);
        }
    }

    private notifyDiffListeners(
        baseline: Document,
        baselineDiff: AuthorDocDiff,
    ): void {
        const listeners = [...this.diffListeners];
        for (const listener of listeners) {
            listener.onDiff(this, baseline, baselineDiff);
        }
    }
}
