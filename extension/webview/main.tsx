import "./bootstrap_theme.css";
import * as ReactDomClient from "react-dom/client";
import * as FunctionCalls from "../messaging/function_calls";
import type * as SendRuntimeCommands from "../messaging/old_mechanism/send_runtime_commands";
import * as VscodeChannel from "../messaging/channels/vscode_channel";
import * as RenderedDocument from "./controllers/document/rendered_document";
import * as WebviewCommandExecutor from "./webview_command_executor";

declare function acquireVsCodeApi(): {
    postMessage: SendRuntimeCommands.SendMessagesToVscode;
};

function openTheAuthorFileEditor(): void {
    const vscodeApi = acquireVsCodeApi();
    const channel = VscodeChannel.VscodeChannel.inWebview(vscodeApi);
    FunctionCalls.bindOutboundChannel(channel);
    FunctionCalls.bindInboundChannel(channel);
    const sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode =
        vscodeApi.postMessage;
    const rootElement = document.getElementById("author-file-editor-root")!;
    const root = ReactDomClient.createRoot(rootElement);
    const commandExecutor = new WebviewCommandExecutor.WebviewCommandExecutor(
        root,
        sendMessagesToVscode,
    );

    RenderedDocument.connect(commandExecutor, sendMessagesToVscode);

    const executeMessage =
        commandExecutor.executeMessageReceivedFromVscodeRuntime.bind(
            commandExecutor,
        );
    window.addEventListener("message", executeMessage);
}

openTheAuthorFileEditor();
