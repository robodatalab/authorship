import * as vscode from "vscode";
import * as AuthorFileSessionManager from "./author_file_session_manager";
import * as ServerPanelProvider from "../async_jobs/server_panel_provider";
import * as ServerStatusBarItem from "../async_jobs/server_status_bar_item";
import * as ServerProcess from "../async_jobs/server_process";
import * as AuthorshipPanelPage from "../webview/authorship_panel_page";
import * as ModelServer from "./settings/model_server";
import * as ServerStatus from "./settings/server_status";
import "./runtime_commands/apply_diff";
import "./runtime_commands/check_prose";
import "./runtime_commands/divide_into_parts";
import "./runtime_commands/export_epub";
import "./runtime_commands/export_markdown";
import "./runtime_commands/fix_style";
import "./runtime_commands/import_markdown";
import "./runtime_commands/open_as_text";
import "./runtime_commands/run_all";

export function activate(context: vscode.ExtensionContext) {
    const log = vscode.window.createOutputChannel("Authorship", { log: true });
    context.subscriptions.push(log);

    if (ModelServer.theLaunchConfigurationOwnsTheServer()) {
        log.appendLine(
            `the launch configuration owns the server on ${ModelServer.CONNECTION.port}`,
        );
    } else {
        const serverProcess = new ServerProcess.ServerProcess(
            context,
            ModelServer.CONNECTION,
            ModelServer.MODEL_SERVER,
            log,
        );
        context.subscriptions.push(serverProcess);
    }

    const mediaFolder = vscode.Uri.joinPath(context.extensionUri, "media");
    const distFolder = vscode.Uri.joinPath(context.extensionUri, "dist");
    const authorshipPanel = new ServerPanelProvider.ServerPanelProvider(
        ModelServer.CONNECTION,
        ModelServer.JOBS,
        [mediaFolder, distFolder],
        (webview) =>
            AuthorshipPanelPage.authorshipPanelPage(
                webview,
                context.extensionUri,
            ),
    );
    const authorFileEditor =
        new AuthorFileSessionManager.AuthorFileSessionManager(context, log);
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

    const serverStatusBarItem = new ServerStatusBarItem.ServerStatusBarItem(
        ModelServer.CONNECTION,
        ServerStatus.renderStatus,
    );
    context.subscriptions.push(serverStatusBarItem);
}

export function deactivate() {}
