import * as Path from "node:path";
import * as WorkerThreads from "node:worker_threads";

import * as FunctionCalls from "../../../../extension/messaging/function_calls";
import * as PortChannel from "./port_channel";

export class OpenFile {
    name = "old name";

    rename(name: string): void {
        this.name = name;
    }

    append(text: string): void {
        this.name += text;
    }

    getName(): string {
        return this.name;
    }
}

class Panel {
    title = "";
    readonly webview: PortChannel.PortChannel;

    constructor(port: WorkerThreads.MessagePort) {
        this.webview = new PortChannel.PortChannel(port);
    }
}

function resolveCustomEditor(openFile: OpenFile, panel: Panel): void {
    panel.title = openFile.name;
    FunctionCalls.bindOutboundChannel(panel.webview);
    FunctionCalls.bindInboundChannel(panel.webview);
}

function openCustomDocument(port: WorkerThreads.MessagePort): void {
    const openFile = new OpenFile();
    const panel = new Panel(port);
    resolveCustomEditor(openFile, panel);
}

const written: string[] = [];

export function getWritten(): string[] {
    return written;
}

export function add(first: number, second: number): number {
    return first + second;
}

export async function write(text: string): Promise<void> {
    written.push(`${text} starts`);
    await Promise.resolve();
    written.push(`${text} ends`);
}

export function fail(): void {
    throw new Error("The disk is full.");
}

export function bigResult(): bigint {
    return 1n;
}

export function endlessJob(): Promise<void> {
    return new Promise(() => undefined);
}

const object1 = new OpenFile();
object1.rename("some name");
const object1Registration = FunctionCalls.addRef(object1, "object1");

export function closeObject1(): void {
    object1Registration.dispose();
}

const { runtimePort } = WorkerThreads.workerData;
const pipe = new PortChannel.PortChannel(runtimePort);
FunctionCalls.bindOutboundChannel(pipe);
FunctionCalls.bindInboundChannel(pipe);
FunctionCalls.bindInboundChannel(pipe, { Path });
WorkerThreads.parentPort!.on("message", openCustomDocument);
