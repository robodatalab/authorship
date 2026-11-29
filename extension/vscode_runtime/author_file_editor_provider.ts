import * as vscode from "vscode";
import {
    authorFileEditorPage,
    whereTheWebviewMayReadFrom,
} from "./author_file_editor_page";
import { AuthorFileEditorSession } from "./author_file_editor_session";
import { AsyncJobStates } from "./async_jobs/async_job_states";
import { VsCodeUndoTracker } from "./change_tracking/vscode_undo_tracker";
import { FindMatches } from "./external_representations/find_matches";
import { ProseErrors } from "./external_representations/prose_errors";
import { WordCounts } from "./external_representations/word_counts";
import { WordRangeHighlighter } from "./external_representations/word_range_highlighter";
import { WebviewRenderStateSynchronizer } from "./webview_commands/webview_render_state_synchronizer";
import { StoryGenerationWorkflow } from "./story_generation/story_generation_workflow";
import { RevertDocumentCommand } from "./runtime_commands/revert_document";
import { SaveDocumentCommand } from "./runtime_commands/save_document";
import { SaveDocumentAsCommand } from "./runtime_commands/save_document_as";
import { VsCodeCommandExecutor } from "./vscode_command_executor";
import { loadTemplates, watchSettings } from "./settings/file";
import { watchTheAuthorFileForChanges } from "./change_tracking/author_file_watcher";
import { useTemplates } from "./settings/model";

export class AuthorFileEditorProvider implements vscode.CustomEditorProvider<AuthorFileEditorSession> {
    public static readonly viewType = "authorship.authorEditor";

    private readonly edited = new vscode.EventEmitter<
        vscode.CustomDocumentEditEvent<AuthorFileEditorSession>
    >();
    private readonly commandExecutors = new Map<
        string,
        VsCodeCommandExecutor
    >();
    readonly onDidChangeCustomDocument = this.edited.event;

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly log: vscode.LogOutputChannel,
    ) {}

    async openCustomDocument(
        uri: vscode.Uri,
        openContext: vscode.CustomDocumentOpenContext,
    ): Promise<AuthorFileEditorSession> {
        const fileToOpen = openContext.backupId
            ? vscode.Uri.parse(openContext.backupId)
            : uri;
        const bytes = await vscode.workspace.fs.readFile(fileToOpen);
        const text = new TextDecoder().decode(bytes);
        const session = AuthorFileEditorSession.fromText(uri, text);
        return session;
    }

    resolveCustomEditor(
        session: AuthorFileEditorSession,
        panel: vscode.WebviewPanel,
    ): void {
        this.initAuthorEditorProvider(session, panel);
    }

    private initAuthorEditorProvider(
        session: AuthorFileEditorSession,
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
        const asyncJobStates = new AsyncJobStates(panel);
        const observers = [
            new WebviewRenderStateSynchronizer(panel),
            new WordRangeHighlighter(panel),
            new WordCounts(panel),
            asyncJobStates,
        ];
        const observerSubscriptions = observers.map((observer) =>
            session.subscribeToDocument(observer),
        );
        const synchronizers = [
            new ProseErrors(panel),
            new FindMatches(panel),
            new VsCodeUndoTracker(session, this.edited),
        ];
        const synchronizerSubscriptions = synchronizers.map((synchronizer) =>
            session.subscribeToDiffs(synchronizer),
        );
        const storyGenerationWorkflow = new StoryGenerationWorkflow(
            session,
            asyncJobStates,
            panel,
        );
        void storyGenerationWorkflow.showWhereItStands();
        const commandExecutor = new VsCodeCommandExecutor(
            session,
            this.log,
        );
        this.commandExecutors.set(session.uri.toString(), commandExecutor);

        const readTemplates = (): void => {
            void loadTemplates(session.uri).then(useTemplates);
        };
        readTemplates();
        const templatesWatcher = watchSettings(session.uri, readTemplates);

        const onMessageFromWebView = panel.webview.onDidReceiveMessage(
            (message: Record<string, unknown>) => {
                commandExecutor.deserializeAndExecuteMessage(message);
            },
        );

        const watchingTheFile = watchTheAuthorFileForChanges(
            session,
            commandExecutor,
        );

        const disposables = [
            ...observerSubscriptions,
            ...synchronizerSubscriptions,
            templatesWatcher,
            watchingTheFile,
            onMessageFromWebView,
        ];
        panel.onDidDispose(() => {
            this.deleteAuthorEditorProvider(session, disposables);
        });
    }

    private deleteAuthorEditorProvider(
        session: AuthorFileEditorSession,
        disposables: vscode.Disposable[],
    ): void {
        for (const disposable of disposables) {
            disposable.dispose();
        }
        this.commandExecutors.delete(session.uri.toString());
    }

    async saveCustomDocument(session: AuthorFileEditorSession): Promise<void> {
        await this.commandExecutors
            .get(session.uri.toString())
            ?.processCommand(new SaveDocumentCommand());
    }

    async saveCustomDocumentAs(
        session: AuthorFileEditorSession,
        destination: vscode.Uri,
    ): Promise<void> {
        await this.commandExecutors
            .get(session.uri.toString())
            ?.processCommand(new SaveDocumentAsCommand(destination));
    }

    async revertCustomDocument(
        session: AuthorFileEditorSession,
    ): Promise<void> {
        await this.commandExecutors
            .get(session.uri.toString())
            ?.processCommand(new RevertDocumentCommand());
    }

    async backupCustomDocument(
        session: AuthorFileEditorSession,
        context: vscode.CustomDocumentBackupContext,
    ): Promise<vscode.CustomDocumentBackup> {
        await this.commandExecutors
            .get(session.uri.toString())
            ?.processCommand(new SaveDocumentAsCommand(context.destination));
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
