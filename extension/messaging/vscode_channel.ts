import type * as FunctionCalls from "./function_calls";

/**
 * Messaging channel for VS Code extensions. Connects the extension to a webview.
 *
 * Each side creates its own instance from the object VS Code gives it:
 * - extension: `VscodeChannel.inExtension(panel.webview)`
 * - webview: `VscodeChannel.inWebview(acquireVsCodeApi())`
 */
export class VscodeChannel
    implements FunctionCalls.OutboundChannel, FunctionCalls.InboundChannel
{
    static inExtension(
        webview: FunctionCalls.OutboundChannel & FunctionCalls.InboundChannel,
    ): VscodeChannel {
        return new VscodeChannel(webview, webview);
    }

    static inWebview(vscodeApi: FunctionCalls.OutboundChannel): VscodeChannel {
        const pageWindow = { onDidReceiveMessage: onDidReceiveWindowMessage };
        return new VscodeChannel(vscodeApi, pageWindow);
    }

    private constructor(
        private readonly sender: FunctionCalls.OutboundChannel,
        private readonly receiver: FunctionCalls.InboundChannel,
    ) {}

    postMessage(message: string): void {
        this.sender.postMessage(message);
    }

    onDidReceiveMessage(
        listener: (message: string) => void,
    ): FunctionCalls.Disposable {
        return this.receiver.onDidReceiveMessage(listener);
    }
}

function onDidReceiveWindowMessage(
    listener: (message: string) => void,
): FunctionCalls.Disposable {
    return new WindowMessageListener(listener);
}

class WindowMessageListener implements FunctionCalls.Disposable {
    constructor(private readonly listener: (message: string) => void) {
        window.addEventListener("message", this);
    }

    handleEvent(event: MessageEvent<string>): void {
        this.listener(event.data);
    }

    dispose(): void {
        window.removeEventListener("message", this);
    }
}
