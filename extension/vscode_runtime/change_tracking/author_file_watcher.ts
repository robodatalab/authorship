import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

export function watchTheAuthorFileForChanges(
    session: AuthorFileSession.AuthorFileSession,
    _commandExecutor: VscodeCommandExecutor.VsCodeCommandExecutor,
): vscode.Disposable {
    // CHANGE 8: the file watcher gets the session when it is attached
    const documentTextListener = new DocumentTextListener();
    const subscription = session.subscribeToDocument(documentTextListener);
    return subscription;
}

class DocumentTextListener implements AuthorFileSession.DocumentListener {
    private text = "";
    private fileWatcherDisposable: vscode.Disposable | null = null;

    // CHANGE 8: the file watcher gets the session when it is attached
    onAttached(session: AuthorFileSession.AuthorFileSession): void {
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
        _session: AuthorFileSession.AuthorFileSession,
        document: Storydoc.Document,
    ): void {
        this.text = document.serialize();
    }

    onDetached(): void {
        this.fileWatcherDisposable?.dispose();
        this.fileWatcherDisposable = null;
    }

    private async onFileChanged(
        session: AuthorFileSession.AuthorFileSession,
    ): Promise<void> {
        const bytes = await vscode.workspace.fs.readFile(session.uri);
        const savedText = new TextDecoder().decode(bytes);
        if (savedText === this.text) {
            return;
        }
        const reloadedDocument = Storydoc.Document.deserialize(
            savedText,
            session.uri.fsPath,
        );
        session.modifyDocument(() => reloadedDocument);
    }
}
