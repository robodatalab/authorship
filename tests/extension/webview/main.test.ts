import * as Vitest from "vitest";
import { vi } from "vitest";

import * as FunctionCalls from "../../../extension/messaging/function_calls";
import "../../../extension/webview/main";

const postMessage = vi.hoisted(() => {
    const postMessageToRuntime = vi.fn();
    vi.stubGlobal("acquireVsCodeApi", () => ({
        postMessage: postMessageToRuntime,
    }));
    document.body.innerHTML = `<div id="author-file-editor-root"></div>`;
    return postMessageToRuntime;
});

export function fakeRuntimeFunction(): void {}

Vitest.describe("calling the runtime", () => {
    Vitest.it("sends the call", () => {
        void FunctionCalls.call(fakeRuntimeFunction);

        const sentCall = JSON.parse(postMessage.mock.lastCall![0]);
        Vitest.expect(sentCall.functionCall).toEqual({
            functionPath: [
                "tests/extension/webview/main.test",
                "fakeRuntimeFunction",
            ],
            args: [],
        });
    });
});
