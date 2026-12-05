import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

export function watchTheAuthorFileForChanges(
    session: AuthorFileSession.AuthorFileSession,
    _commandExecutor: VscodeCommandExecutor.VsCodeCommandExecutor,
): vscode.Disposable {
    const documentTextListener = new DocumentTextListener(session);
    const subscription = session.subscribeToDocument(documentTextListener);
    return subscription;
}

class DocumentTextListener implements AuthorFileSession.DocumentListener {
    private text = "";
    private fileWatcherDisposable: vscode.Disposable | null = null;

    constructor(
        private readonly session: AuthorFileSession.AuthorFileSession,
    ) {}

    onAttached(): void {
        const folder = vscode.Uri.joinPath(this.session.uri, "..");
        const pathSegments = this.session.uri.path.split("/");
        const fileName = pathSegments.pop() ?? "";
        const filePattern = new vscode.RelativePattern(folder, fileName);
        const fileWatcher =
            vscode.workspace.createFileSystemWatcher(filePattern);
        const fileChangeSubscription = fileWatcher.onDidChange(() =>
            this.onFileChanged(),
        );
        this.fileWatcherDisposable = vscode.Disposable.from(
            fileChangeSubscription,
            fileWatcher,
        );
    }

    onDocument(document: Storydoc.Document): void {
        this.text = document.serialize();
    }

    onDetached(): void {
        this.fileWatcherDisposable?.dispose();
        this.fileWatcherDisposable = null;
    }

    private async onFileChanged(): Promise<void> {
        const bytes = await vscode.workspace.fs.readFile(this.session.uri);
        const savedText = new TextDecoder().decode(bytes);
        if (savedText === this.text) {
            return;
        }
        const reloadedDocument = Storydoc.Document.deserialize(
            savedText,
            this.session.uri.fsPath,
        );
        this.session.modifyDocument(() => reloadedDocument);
    }
}
