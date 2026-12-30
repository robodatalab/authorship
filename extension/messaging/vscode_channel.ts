import type * as FunctionCalls from "./function_calls";

/**
 * Messaging channel for VS Code extensions. Connects the extension to a webview.
 *
 * To instantiate a cross-component channel, call the respective factory methods.
 */
export class VscodeChannel
    implements FunctionCalls.OutboundChannel, FunctionCalls.InboundChannel
{
    /**
     * A factory method that instantiates the vscode-extension side
     * terminal of the channel.
     *
     * @param webview
     * @returns
     */
    static inExtension(
        webview: FunctionCalls.OutboundChannel & FunctionCalls.InboundChannel,
    ): VscodeChannel {
        return new VscodeChannel(webview, webview);
    }

    /**
     * A factory method that instantiates the webview-extension side
     * terminal of the channel.
     *
     * @param vscodeApi
     * @returns
     */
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
