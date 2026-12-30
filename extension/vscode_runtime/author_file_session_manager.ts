import * as vscode from "vscode";
import * as Storydoc from "authordoc/storydoc";
import {
    authorFileEditorPage,
    whereTheWebviewMayReadFrom,
} from "../webview/author_file_editor_page";
import * as FunctionCalls from "../messaging/function_calls";
import * as VscodeChannel from "../messaging/vscode_channel";
import { AuthorFileSession } from "./author_file_session";
import * as AsyncJobProgressTracker from "./webview_commands/async_job_progress_tracker";
import { VsCodeUndoTracker } from "../document_session/change_tracking/vscode_undo_tracker";
import * as TextReferencesSynchronizer from "./webview_commands/text_references_synchronizer";
import { WordCounts } from "./webview_commands/word_counts_synchronizer";
import * as WebviewRenderStateSynchronizer from "./webview_commands/webview_render_state_synchronizer";
import {
    type RuntimeCommand,
    VsCodeCommandExecutor,
} from "./runtime_commands/runtime_command";
import { loadTemplates, watchSettings } from "./settings/file";
import { watchTheFileForChanges } from "../document_session/change_tracking/file_watcher";
import { useTemplates } from "./settings/model";
import { TextReferencesManager } from "./webview_commands/text_references_manager";

export class AuthorFileSessionManager implements vscode.CustomEditorProvider<AuthorFileSession> {
    public static readonly viewType = "authorship.authorEditor";

    private readonly edited = new vscode.EventEmitter<
        vscode.CustomDocumentEditEvent<AuthorFileSession>
    >();
    private static readonly commandExecutors = new Map<
        string,
        VsCodeCommandExecutor
    >();
    readonly onDidChangeCustomDocument = this.edited.event;

    static getCommandQueue(
        session: AuthorFileSession,
    ): VsCodeCommandExecutor | null {
        const commandQueue =
            AuthorFileSessionManager.commandExecutors.get(
                session.uri.toString(),
            ) ?? null;
        return commandQueue;
    }

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly log: vscode.LogOutputChannel,
    ) {}

    /** Creates the session for a file VS Code opens, reading it from the file or, after a crash, from its backup. */
    async openCustomDocument(
        uri: vscode.Uri,
        openContext: vscode.CustomDocumentOpenContext,
    ): Promise<AuthorFileSession> {
        const fileToOpen = openContext.backupId
            ? vscode.Uri.parse(openContext.backupId)
            : uri;
        const bytes = await vscode.workspace.fs.readFile(fileToOpen);
        const text = new TextDecoder().decode(bytes);
        const session = AuthorFileSession.fromText(uri, text);
        return session;
    }

    /** Connects one editor panel to an open session: draws the webview and attaches everything that keeps the panel, the undo history and the jobs in step with the document. */
    resolveCustomEditor(
        session: AuthorFileSession,
        panel: vscode.WebviewPanel,
    ): void {
        panel.webview.options = {
            enableScripts: true,
            localResourceRoots: whereTheWebviewMayReadFrom(
                this.context.extensionUri,
                session.uri,
            ),
        };
        panel.webview.html = authorFileEditorPage(
            panel.webview,
            this.context.extensionUri,
            session.uri,
        );
        const channel = VscodeChannel.VscodeChannel.inExtension(panel.webview);
        const outboundChannel = FunctionCalls.bindOutboundChannel(channel);
        const inboundChannel = FunctionCalls.bindInboundChannel(channel);
        const documentUri = session.uri.toString();
        const sessionRegistration = FunctionCalls.addRef(session, documentUri);
        const commandExecutor = new VsCodeCommandExecutor(session, this.log);
        AuthorFileSessionManager.commandExecutors.set(
            session.uri.toString(),
            commandExecutor,
        );
        const observers = [
            new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                panel,
            ),
            new WordCounts(panel),
        ];
        const observerSubscriptions = observers.map((observer) =>
            session.subscribeToDocument(observer),
        );
        const textReferencesManagerDestructor = session.registerManager(
            new TextReferencesManager(panel),
        );
        const synchronizers = [
            new WebviewRenderStateSynchronizer.DocumentRenderStateSynchronizer(
                panel,
            ),
            new TextReferencesSynchronizer.TextReferencesSynchronizer(),
            new VsCodeUndoTracker(this.edited),
        ];
        const synchronizerSubscriptions = synchronizers.map((synchronizer) =>
            session.subscribeToDiffs(synchronizer),
        );
        const jobProgressTracker =
            AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance();
        jobProgressTracker.setPanel(panel);

        const readTemplates = (): void => {
            void loadTemplates(session.uri).then(useTemplates);
        };
        readTemplates();
        const templatesWatcher = watchSettings(session.uri, readTemplates);

        const onMessageFromWebView = panel.webview.onDidReceiveMessage(
            (message: string) => {
                const commandQueue =
                    AuthorFileSessionManager.getCommandQueue(session);
                commandQueue?.deserializeAndExecuteMessage(message);
            },
        );

        const watchingTheFile = watchTheFileForChanges(
            session,
            (text, filePath) => Storydoc.Document.deserialize(text, filePath),
        );

        const disposables = [
            ...observerSubscriptions,
            ...synchronizerSubscriptions,
            templatesWatcher,
            watchingTheFile,
            onMessageFromWebView,
            outboundChannel,
            inboundChannel,
            sessionRegistration,
            textReferencesManagerDestructor,
        ];
        panel.onDidDispose(() => {
            this.deleteAuthorEditorProvider(session, disposables);
        });
    }

    private deleteAuthorEditorProvider(
        session: AuthorFileSession,
        disposables: vscode.Disposable[],
    ): void {
        for (const disposable of disposables) {
            disposable.dispose();
        }
        AuthorFileSessionManager.commandExecutors.delete(
            session.uri.toString(),
        );
    }

    /** Writes the session's document over its own file. */
    async saveCustomDocument(session: AuthorFileSession): Promise<void> {
        const commandQueue = AuthorFileSessionManager.getCommandQueue(session);
        const saveDocument = new SaveDocumentCommand();
        await commandQueue?.send(saveDocument);
    }

    /** Writes the session's document to another file the author picked. */
    async saveCustomDocumentAs(
        session: AuthorFileSession,
        destination: vscode.Uri,
    ): Promise<void> {
        const commandQueue = AuthorFileSessionManager.getCommandQueue(session);
        const saveDocumentAs = new SaveDocumentAsCommand(destination);
        await commandQueue?.send(saveDocumentAs);
    }

    /** Throws away the session's unsaved changes by loading the document back from its file. */
    async revertCustomDocument(session: AuthorFileSession): Promise<void> {
        const commandQueue = AuthorFileSessionManager.getCommandQueue(session);
        const revertDocument = new RevertDocumentCommand();
        await commandQueue?.send(revertDocument);
    }

    /** Keeps a copy of the unsaved document where VS Code asks, so VS Code can bring it back after a crash or a reload. */
    async backupCustomDocument(
        session: AuthorFileSession,
        context: vscode.CustomDocumentBackupContext,
    ): Promise<vscode.CustomDocumentBackup> {
        const commandQueue = AuthorFileSessionManager.getCommandQueue(session);
        const backUpDocument = new SaveDocumentAsCommand(context.destination);
        await commandQueue?.send(backUpDocument);
        return {
            id: context.destination.toString(),
            delete: () =>
                void vscode.workspace.fs.delete(context.destination).then(
                    () => undefined,
                    () => undefined,
                ),
        };
    }
}

// These commands are local, for the use of session manager, which when interacting with
// the document needs to go through a queue in order to preserve the ordering
// of commands that modify the document issued from other parts of the system.

class SaveDocumentCommand implements RuntimeCommand {
    async invoke(session: AuthorFileSession): Promise<void> {
        await session.save(session.uri);
    }
}

class SaveDocumentAsCommand implements RuntimeCommand {
    constructor(private readonly destination: vscode.Uri) {}

    async invoke(session: AuthorFileSession): Promise<void> {
        await session.save(this.destination);
    }
}

class RevertDocumentCommand implements RuntimeCommand {
    async invoke(session: AuthorFileSession): Promise<void> {
        await session.modifyDocumentAsync(async () => {
            const bytes = await vscode.workspace.fs.readFile(session.uri);
            const text = new TextDecoder().decode(bytes);
            return Storydoc.Document.deserialize(text, session.uri.fsPath);
        });
    }
}
