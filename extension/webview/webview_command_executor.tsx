import type { Root } from "react-dom/client";
import type { SendMessagesToVscode } from "../vscode_runtime/runtime_commands/send_runtime_commands";
import { AuthorEditor } from "./author_editor/AuthorEditor";
import { deserializeWebviewCommand } from "../vscode_runtime/webview_commands/webview_command";
import { WebviewRenderState } from "../vscode_runtime/webview_render_state";

export class WebviewCommandExecutor {
    private renderState = new WebviewRenderState();

    constructor(
        private readonly root: Root,
        private readonly sendMessagesToVscode: SendMessagesToVscode,
    ) {
        this.drawTheCanvas(this.renderState);
    }

    executeMessageReceivedFromVscodeRuntime(message: MessageEvent): void {
        const command = deserializeWebviewCommand(message.data);
        const newRenderState = command.integrate(this.renderState);
        this.drawTheCanvas(newRenderState);
        this.renderState = newRenderState;
    }

    private drawTheCanvas(renderState: WebviewRenderState): void {
        const highlights = Object.values(renderState.textReferences).flat();
        this.root.render(
            <AuthorEditor
                document={renderState.document}
                highlights={highlights}
            />,
        );
    }
}
