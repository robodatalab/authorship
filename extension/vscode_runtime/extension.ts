import * as vscode from "vscode";
import * as AuthorFileSessionManager from "./author_file_session_manager";
import * as AuthorshipPanelProvider from "./authorship_panel_provider";
import * as StatusBar from "./llm/status_bar";
import * as Process from "./server/process";
import * as Fetch from "./server/fetch";

export function activate(context: vscode.ExtensionContext) {
    const log = vscode.window.createOutputChannel("Authorship", { log: true });
    context.subscriptions.push(log);

    context.subscriptions.push(
        new Process.ModelServer(context, Fetch.serverPort(), log),
    );

    const authorshipPanel = new AuthorshipPanelProvider.AuthorshipPanelProvider(
        context,
    );
    const authorFileEditor =
        new AuthorFileSessionManager.AuthorFileSessionManager(context, log, []);
    context.subscriptions.push(
        vscode.window.registerCustomEditorProvider(
            AuthorFileSessionManager.AuthorFileSessionManager.viewType,
            authorFileEditor,
            {
                webviewOptions: { retainContextWhenHidden: true },
                supportsMultipleEditorsPerDocument: false,
            },
        ),
    );

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            "authorship.manuscript",
            authorshipPanel,
            { webviewOptions: { retainContextWhenHidden: true } },
        ),
    );

    context.subscriptions.push(new StatusBar.ServerStatusBarItem());
}

export function deactivate() {}
