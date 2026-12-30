import type * as WorkerThreads from "node:worker_threads";

import type * as FunctionCalls from "../../../../extension/messaging/function_calls";

export class PortChannel
    implements FunctionCalls.OutboundChannel, FunctionCalls.InboundChannel
{
    constructor(private readonly port: WorkerThreads.MessagePort) {}

    postMessage(message: string): void {
        this.port.postMessage(message);
    }

    onDidReceiveMessage(
        listener: (message: string) => void,
    ): FunctionCalls.Disposable {
        this.port.on("message", listener);
        const dispose = this.port.off.bind(this.port, "message", listener);
        return { dispose };
    }
}
