import * as Vitest from "vitest";
import { vi } from "vitest";

import * as ServerConnection from "../../../extension/async_jobs/server_connection";
import * as ServerProcess from "../../../extension/async_jobs/server_process";
import * as Vscode from "../vscode";

Vitest.describe("ServerProcess", () => {
    Vitest.beforeEach(() => {
        Vscode.linesWrittenToTheLog.length = 0;
        Vscode.shownMessages.length = 0;
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("uses a server that is answering already", async () => {
        vi.stubGlobal("fetch", async () => Response.json({ ok: true }));
        const log = Vscode.window.createOutputChannel("Notebooks");

        new ServerProcess.ServerProcess(
            { extensionUri: Vscode.Uri.file("/extension") } as never,
            new ServerConnection.ServerConnection(() => 4321),
            {
                pythonModule: "notebook_server",
                installationTitle: "Notebooks: installing the server",
                installationFailure: "Notebooks could not install the server",
            },
            log as never,
        );

        await vi.waitFor(() => {
            Vitest.expect(Vscode.linesWrittenToTheLog).toEqual([
                "a server is already listening on 4321, so this window will use that one",
            ]);
        });
    });

    Vitest.it("says in the app's words that it cannot install", async () => {
        vi.stubGlobal("fetch", async () => {
            throw new Error("connection refused");
        });
        const log = Vscode.window.createOutputChannel("Notebooks");

        new ServerProcess.ServerProcess(
            { extensionUri: Vscode.Uri.file("/extension") } as never,
            new ServerConnection.ServerConnection(() => 4321),
            {
                pythonModule: "notebook_server",
                installationTitle: "Notebooks: installing the server",
                installationFailure: "Notebooks could not install the server",
            },
            log as never,
        );

        await vi.waitFor(() => {
            Vitest.expect(Vscode.shownMessages).toEqual([
                Vitest.expect.stringMatching(
                    /^Notebooks could not install the server: /,
                ),
            ]);
        });
    });
});
