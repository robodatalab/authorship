import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as ServerConnection from "../../../extension/async_jobs/server_connection";
import * as ServerStatusBarItem from "../../../extension/async_jobs/server_status_bar_item";

Vitest.describe("ServerStatusBarItem", () => {
    Vitest.afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    Vitest.it("shows the app's reading of a server that is ready", async () => {
        vi.stubGlobal("fetch", async () => Response.json({ ok: true }));
        const item = { text: "", tooltip: "", show: vi.fn() };
        vi.spyOn(vscode.window, "createStatusBarItem").mockReturnValue(
            item as never,
        );

        new ServerStatusBarItem.ServerStatusBarItem(
            new ServerConnection.ServerConnection(() => 4321),
            (phase) => ({
                text: `Notebooks: ${phase}`,
                tooltip: `The server is ${phase}.`,
            }),
        );

        Vitest.expect(item.text).toBe("Notebooks: offline");
        await vi.waitFor(() => {
            Vitest.expect(item.text).toBe("Notebooks: ready");
        });
        Vitest.expect(item.tooltip).toBe("The server is ready.");
    });
});
