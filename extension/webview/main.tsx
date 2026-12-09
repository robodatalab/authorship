import "./bootstrap_theme.css";
import * as ReactDomClient from "react-dom/client";
import type * as SendRuntimeCommands from "../vscode_runtime/runtime_commands/send_runtime_commands";
import * as WebviewCommandExecutor from "./webview_command_executor";

declare function acquireVsCodeApi(): {
    postMessage: SendRuntimeCommands.SendMessagesToVscode;
};

function openTheAuthorFileEditor(): void {
    const vscodeApi = acquireVsCodeApi();
    const sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode =
        vscodeApi.postMessage;
    const rootElement = document.getElementById("author-file-editor-root")!;
    const root = ReactDomClient.createRoot(rootElement);
    const commandExecutor = new WebviewCommandExecutor.WebviewCommandExecutor(
        root,
        sendMessagesToVscode,
    );

    window.addEventListener("message", (message: MessageEvent) => {
        commandExecutor.executeMessageReceivedFromVscodeRuntime(message);
    });

    sendMessagesToVscode({ type: "ready" });
}

openTheAuthorFileEditor();
