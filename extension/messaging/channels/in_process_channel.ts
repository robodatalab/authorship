import type * as FunctionCalls from "./function_calls";

/**
 * Messaging channel for applications where the caller and
 * the receiver run in the same process and share one instance.
 *
 * Messages do not reach other processes.
 */
export class InProcessChannel
    implements FunctionCalls.OutboundChannel, FunctionCalls.InboundChannel
{
    private readonly listeners = new Set<(message: string) => void>();

    postMessage(message: string): void {
        for (const listener of this.listeners) {
            listener(message);
        }
    }

    onDidReceiveMessage(
        listener: (message: string) => void,
    ): FunctionCalls.Disposable {
        this.listeners.add(listener);
        const dispose = this.listeners.delete.bind(this.listeners, listener);
        return { dispose };
    }
}
