import * as Path from "node:path";
import * as Vitest from "vitest";

import * as FunctionCalls from "../../../extension/messaging/function_calls";

class FakeOpenFile {
    name = "old name";

    rename(name: string): void {
        this.name = name;
    }
}

export const fakeOpenFiles = Array.from(
    { length: 50 },
    () => new FakeOpenFile(),
);

export const fakeWritten: string[] = [];

export function fakeAdd(first: number, second: number): number {
    return first + second;
}

export async function fakeWrite(text: string): Promise<void> {
    fakeWritten.push(`${text} starts`);
    await Promise.resolve();
    fakeWritten.push(`${text} ends`);
}

export function fakeFail(): void {
    throw new Error("The disk is full.");
}

export function fakeBigResult(): bigint {
    return 1n;
}

export function fakeEndlessJob(): Promise<void> {
    return new Promise(() => undefined);
}

const fakeListeners = new Set<(message: string) => void>();

const fakePipe = {
    postMessage(message: string): void {
        for (const listener of fakeListeners) {
            listener(message);
        }
    },
    onDidReceiveMessage(
        listener: (message: string) => void,
    ): FunctionCalls.Disposable {
        fakeListeners.add(listener);
        return { dispose: () => fakeListeners.delete(listener) };
    },
};

Vitest.describe("webview calls runtime", () => {
    let outbound: FunctionCalls.Disposable;
    let inbound: FunctionCalls.Disposable;

    Vitest.beforeEach(() => {
        outbound = FunctionCalls.bindOutboundChannel(fakePipe);
        inbound = FunctionCalls.bindInboundChannel(fakePipe);
    });

    Vitest.afterEach(() => {
        outbound.dispose();
        inbound.dispose();
    });

    Vitest.it("a function", async () => {
        const sum = await FunctionCalls.call(fakeAdd, 1, 2);

        Vitest.expect(sum).toBe(3);
    });

    Vitest.it("call a method on one of many objects", async () => {
        await FunctionCalls.call(fakeOpenFiles[37].rename, "new name");

        Vitest.expect(fakeOpenFiles[37].name).toBe("new name");
        Vitest.expect(fakeOpenFiles[36].name).toBe("old name");
    });

    Vitest.it("one call after another, never at once", async () => {
        void FunctionCalls.call(fakeWrite, "1");
        const lastCall = FunctionCalls.call(fakeWrite, "2");

        Vitest.expect(fakeWritten).toEqual([]);
        await lastCall;
        Vitest.expect(fakeWritten).toEqual([
            "1 starts",
            "1 ends",
            "2 starts",
            "2 ends",
        ]);
    });

    Vitest.it("a function that throws", async () => {
        const failedCall = FunctionCalls.call(fakeFail);

        await Vitest.expect(failedCall).rejects.toThrow("The disk is full.");
    });

    Vitest.it("an object that does not exist", async () => {
        const failedCall = FunctionCalls.call(
            fakeOpenFiles[99].rename,
            "new name",
        );

        await Vitest.expect(failedCall).rejects.toThrow(
            "Nothing to call at tests/extension/messaging/function_calls.test.fakeOpenFiles.99.rename",
        );
    });

    Vitest.it("a function whose result cannot be sent", async () => {
        const failedCall = FunctionCalls.call(fakeBigResult);

        await Vitest.expect(failedCall).rejects.toThrow("BigInt");
    });

    Vitest.it("two pipes do not wait for each other", async () => {
        const dedicated = FunctionCalls.bindInboundChannel(fakePipe, {
            Path,
        });

        const firstResult = await Promise.race([
            FunctionCalls.call(fakeEndlessJob),
            FunctionCalls.call(Path.basename, "/a/b.author"),
        ]);

        Vitest.expect(firstResult).toBe("b.author");
        dedicated.dispose();
    });
});
