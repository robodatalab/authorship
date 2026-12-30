import * as ChildProcess from "node:child_process";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import * as WorkerThreads from "node:worker_threads";
import * as Vitest from "vitest";

import * as FunctionCalls from "../../../extension/messaging/function_calls";
import * as FakeRuntime from "./fake_runtime/fake_runtime";
import * as PortChannel from "./fake_runtime/port_channel";

function buildFakeRuntime(outputFolder: string): void {
    ChildProcess.execFileSync(process.execPath, [
        "--experimental-strip-types",
        "node_modules/webpack/bin/webpack.js",
        "--config",
        "tests/extension/messaging/fake_runtime/webpack.config.js",
        "--output-path",
        outputFolder,
    ]);
}

function fakeVscodeOpenEditor(
    runtime: WorkerThreads.Worker,
): PortChannel.PortChannel {
    const { port1: webviewPort, port2: runtimePort } =
        new WorkerThreads.MessageChannel();
    runtime.postMessage(runtimePort, [runtimePort]);
    return new PortChannel.PortChannel(webviewPort);
}

async function fakeWebviewRename(
    webviewChannel: PortChannel.PortChannel,
): Promise<void> {
    const webviewOutbound = FunctionCalls.bindOutboundChannel(webviewChannel);
    const webviewInbound = FunctionCalls.bindInboundChannel(webviewChannel, {});
    await FunctionCalls.call(FakeRuntime.OpenFile.prototype.rename, "new name");
    webviewOutbound.dispose();
    webviewInbound.dispose();
}

async function fakeWebviewGetName(
    webviewChannel: PortChannel.PortChannel,
): Promise<string> {
    const webviewOutbound = FunctionCalls.bindOutboundChannel(webviewChannel);
    const webviewInbound = FunctionCalls.bindInboundChannel(webviewChannel, {});
    const name = await FunctionCalls.call(
        FakeRuntime.OpenFile.prototype.getName,
    );
    webviewOutbound.dispose();
    webviewInbound.dispose();
    return name;
}

Vitest.describe("webview calls runtime", () => {
    let outputFolder: string;
    let runtime: WorkerThreads.Worker;
    let webviewOutbound: FunctionCalls.Disposable;
    let webviewInbound: FunctionCalls.Disposable;

    Vitest.beforeAll(() => {
        outputFolder = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fake_runtime_"));
        buildFakeRuntime(outputFolder);
    });

    Vitest.beforeEach(() => {
        const { port1: webviewPort, port2: runtimePort } =
            new WorkerThreads.MessageChannel();
        runtime = new WorkerThreads.Worker(
            Path.join(outputFolder, "fake_runtime.js"),
            { workerData: { runtimePort }, transferList: [runtimePort] },
        );
        const webviewChannel = new PortChannel.PortChannel(webviewPort);
        webviewOutbound = FunctionCalls.bindOutboundChannel(webviewChannel);
        webviewInbound = FunctionCalls.bindInboundChannel(webviewChannel, {});
    });

    Vitest.afterEach(async () => {
        webviewOutbound.dispose();
        webviewInbound.dispose();
        await runtime.terminate();
    });

    Vitest.afterAll(() => {
        Fs.rmSync(outputFolder, { recursive: true });
    });

    Vitest.it("a function", async () => {
        const sum = await FunctionCalls.call(FakeRuntime.add, 1, 2);

        Vitest.expect(sum).toBe(3);
    });

    Vitest.it("call a method", async () => {
        const object1Ref =
            await FunctionCalls.ref<FakeRuntime.OpenFile>("object1");

        const name = await FunctionCalls.call(object1Ref.getName);
        await FunctionCalls.call(object1Ref.rename, "new name");
        const newName = await FunctionCalls.call(object1Ref.getName);

        Vitest.expect(name).toBe("some name");
        Vitest.expect(newName).toBe("new name");
    });

    Vitest.it("a method runs once on a pipe with two queues", async () => {
        const object1Ref =
            await FunctionCalls.ref<FakeRuntime.OpenFile>("object1");

        await FunctionCalls.call(object1Ref.append, "!");
        const name = await FunctionCalls.call(object1Ref.getName);

        Vitest.expect(name).toBe("some name!");
    });

    Vitest.it("an object that was not added", async () => {
        const missingRef = FunctionCalls.ref<FakeRuntime.OpenFile>("object2");

        await Vitest.expect(missingRef).rejects.toThrow(
            'No object is registered as "object2"',
        );
    });

    Vitest.it("an object that was removed", async () => {
        const object1Ref =
            await FunctionCalls.ref<FakeRuntime.OpenFile>("object1");
        await FunctionCalls.call(FakeRuntime.closeObject1);

        const failedCall = FunctionCalls.call(object1Ref.getName);

        await Vitest.expect(failedCall).rejects.toThrow(
            'No object is registered as "object1"',
        );
    });

    Vitest.it("call sequencing", async () => {
        const writtenBefore = await FunctionCalls.call(FakeRuntime.getWritten);
        void FunctionCalls.call(FakeRuntime.write, "1");
        await FunctionCalls.call(FakeRuntime.write, "2");
        const writtenAfter = await FunctionCalls.call(FakeRuntime.getWritten);

        Vitest.expect(writtenBefore).toEqual([]);
        Vitest.expect(writtenAfter).toEqual([
            "1 starts",
            "1 ends",
            "2 starts",
            "2 ends",
        ]);
    });
});

Vitest.describe("webview calls runtime without a channel", () => {
    Vitest.it("a function cannot be reached", async () => {
        const failedCall = FunctionCalls.call(FakeRuntime.add, 1, 2);

        await Vitest.expect(failedCall).rejects.toThrow(
            "Cannot reach tests/extension/messaging/fake_runtime/fake_runtime.add: no outbound channel is bound",
        );
    });
});

Vitest.describe("adding an object", () => {
    Vitest.it("under a name that is taken", () => {
        const registration = FunctionCalls.addRef({}, "taken");
        const addAgain = FunctionCalls.addRef.bind(null, {}, "taken");

        Vitest.expect(addAgain).toThrow(
            'An object is already registered as "taken"',
        );
        registration.dispose();
        Vitest.expect(addAgain).not.toThrow();
    });
});
