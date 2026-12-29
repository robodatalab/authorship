import * as vscode from "vscode";

export interface SerializableDocument<Document> {
    clone(): Document;
    serialize(): string;
}

export interface ReversibleDiff<Document> {
    isEmpty(): boolean;
    apply(document: Document): Document;
    invert(): ReversibleDiff<Document>;
}

export interface DocumentListener<
    Document extends SerializableDocument<Document>,
    Diff extends ReversibleDiff<Document>,
> {
    onAttached(session: DocumentSession<Document, Diff>): void;
    onDocument(
        session: DocumentSession<Document, Diff>,
        document: Document,
    ): void;
    onDetached(session: DocumentSession<Document, Diff>): void;
}

export interface DiffListener<
    Document extends SerializableDocument<Document>,
    Diff extends ReversibleDiff<Document>,
> {
    onAttached(session: DocumentSession<Document, Diff>): void;
    onDiff(
        session: DocumentSession<Document, Diff>,
        baseline: Document,
        baselineDiff: Diff,
    ): void;
    onDetached(session: DocumentSession<Document, Diff>): void;
}

export interface ContentManager<
    Document extends SerializableDocument<Document>,
    Diff extends ReversibleDiff<Document>,
> {
    onAttached(session: DocumentSession<Document, Diff>): void;
    onDetached(session: DocumentSession<Document, Diff>): void;
}

export abstract class DocumentSession<
    Document extends SerializableDocument<Document>,
    Diff extends ReversibleDiff<Document>,
>
    implements vscode.CustomDocument
{
    private readonly documentListeners: DocumentListener<Document, Diff>[] = [];
    private readonly diffListeners: DiffListener<Document, Diff>[] = [];
    private readonly managers: ContentManager<Document, Diff>[] = [];
    private editedDocument: Document;
    private isAnnouncingChange = false;

    constructor(
        readonly uri: vscode.Uri,
        document: Document,
    ) {
        this.editedDocument = document;
    }

    protected abstract makeConsistent(
        documentBefore: Document,
        modifiedDocument: Document,
    ): Document;

    protected abstract createDiff(
        documentBefore: Document,
        documentAfter: Document,
    ): Diff;

    get document(): Document {
        const copy = this.editedDocument.clone();
        return copy;
    }

    dispose(): void {
        const managersRegistered = this.managers.splice(0);
        for (const manager of managersRegistered) {
            manager.onDetached(this);
        }
    }

    subscribeToDocument(
        listener: DocumentListener<Document, Diff>,
    ): vscode.Disposable {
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

    subscribeToDiffs(
        listener: DiffListener<Document, Diff>,
    ): vscode.Disposable {
        this.diffListeners.push(listener);
        listener.onAttached(this);
        const subscription = new vscode.Disposable(() => {
            const index = this.diffListeners.indexOf(listener);
            this.diffListeners.splice(index, 1);
            listener.onDetached(this);
        });
        return subscription;
    }

    registerManager(
        manager: ContentManager<Document, Diff>,
    ): vscode.Disposable {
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

    getManager<Manager extends ContentManager<Document, Diff>>(
        managerType: abstract new (...args: never[]) => Manager,
    ): Manager | null {
        const foundManager =
            this.managers.find(
                (manager): manager is Manager => manager instanceof managerType,
            ) ?? null;
        return foundManager;
    }

    applyDiffFromWebview(documentDiff: Diff): void {
        if (documentDiff.isEmpty()) {
            return;
        }
        this.refuseChangeWhileAnnouncing();
        const baseline = this.editedDocument;
        // Every change comes as a diff between two consistent documents (an edit,
        // its undo or redo, the file read back), so applying it keeps the
        // document consistent.
        const changedDocument = documentDiff.apply(baseline);
        this.editedDocument = changedDocument;
        this.announceChange(baseline, documentDiff);
    }

    modifyDocument(modification: (document: Document) => Document): void {
        this.refuseChangeWhileAnnouncing();
        const documentBefore = this.editedDocument;
        const documentToModify = documentBefore.clone();
        const modifiedDocument = modification(documentToModify);
        const consistentDocument = this.makeConsistent(
            documentBefore,
            modifiedDocument,
        );
        this.editedDocument = consistentDocument;
        const diff = this.createDiff(documentBefore, consistentDocument);
        this.announceChange(documentBefore, diff);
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

    private refuseChangeWhileAnnouncing(): void {
        if (this.isAnnouncingChange) {
            throw new Error("A document change cannot start another one.");
        }
    }

    private announceChange(baseline: Document, baselineDiff: Diff): void {
        this.isAnnouncingChange = true;
        try {
            this.notifyDocumentListeners(this.editedDocument);
            this.notifyDiffListeners(baseline, baselineDiff);
        } finally {
            this.isAnnouncingChange = false;
        }
    }

    private notifyDocumentListeners(document: Document): void {
        const listeners = [...this.documentListeners];
        for (const listener of listeners) {
            listener.onDocument(this, document);
        }
    }

    private notifyDiffListeners(baseline: Document, baselineDiff: Diff): void {
        const listeners = [...this.diffListeners];
        for (const listener of listeners) {
            listener.onDiff(this, baseline, baselineDiff);
        }
    }
}
