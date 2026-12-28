import * as vscode from "vscode";

import type * as DocumentSession from "../document_session";

export function watchTheFileForChanges<
    Document extends DocumentSession.SerializableDocument<Document>,
    Diff extends DocumentSession.ReversibleDiff<Document>,
>(
    session: DocumentSession.DocumentSession<Document, Diff>,
    deserialize: (text: string, filePath: string) => Document,
): vscode.Disposable {
    const documentTextListener = new DocumentTextListener<Document, Diff>(
        deserialize,
    );
    const subscription = session.subscribeToDocument(documentTextListener);
    return subscription;
}

class DocumentTextListener<
    Document extends DocumentSession.SerializableDocument<Document>,
    Diff extends DocumentSession.ReversibleDiff<Document>,
> implements DocumentSession.DocumentListener<Document, Diff> {
    private text = "";
    private fileWatcherDisposable: vscode.Disposable | null = null;

    constructor(
        private readonly deserialize: (
            text: string,
            filePath: string,
        ) => Document,
    ) {}

    onAttached(session: DocumentSession.DocumentSession<Document, Diff>): void {
        const folder = vscode.Uri.joinPath(session.uri, "..");
        const pathSegments = session.uri.path.split("/");
        const fileName = pathSegments.pop() ?? "";
        const filePattern = new vscode.RelativePattern(folder, fileName);
        const fileWatcher =
            vscode.workspace.createFileSystemWatcher(filePattern);
        const fileChangeSubscription = fileWatcher.onDidChange(() =>
            this.onFileChanged(session),
        );
        this.fileWatcherDisposable = vscode.Disposable.from(
            fileChangeSubscription,
            fileWatcher,
        );
    }

    onDocument(
        _session: DocumentSession.DocumentSession<Document, Diff>,
        document: Document,
    ): void {
        this.text = document.serialize();
    }

    onDetached(): void {
        this.fileWatcherDisposable?.dispose();
        this.fileWatcherDisposable = null;
    }

    private async onFileChanged(
        session: DocumentSession.DocumentSession<Document, Diff>,
    ): Promise<void> {
        const bytes = await vscode.workspace.fs.readFile(session.uri);
        const savedText = new TextDecoder().decode(bytes);
        if (savedText === this.text) {
            return;
        }
        const reloadedDocument = this.deserialize(
            savedText,
            session.uri.fsPath,
        );
        session.modifyDocument(() => reloadedDocument);
    }
}
