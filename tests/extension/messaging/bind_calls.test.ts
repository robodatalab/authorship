import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as Vitest from "vitest";

import * as BindCalls from "../../../extension/messaging/bind_calls";

Vitest.describe("bindCalls", () => {
    Vitest.it("a call names the module its function lives in", () => {
        const file = path.resolve("extension/webview/buttons.ts");

        const bound = BindCalls.bindCalls(
            `import * as FunctionCalls from "../messaging/function_calls";
import * as Files from "../vscode_runtime/files";
FunctionCalls.call(Files.open[37].save, "a.author");`,
            file,
            [],
        );

        Vitest.expect(bound).toBe(
            `import * as FunctionCalls from "../messaging/function_calls";
import * as Files from "../vscode_runtime/files";
FunctionCalls.call(FunctionCalls.remoteModule<typeof Files>("extension/vscode_runtime/files").open[37].save, "a.author");`,
        );
    });

    Vitest.it("a call reaches a package too", () => {
        const file = path.resolve("extension/webview/buttons.ts");

        const bound = BindCalls.bindCalls(
            `import * as FunctionCalls from "../messaging/function_calls";
import * as vscode from "vscode";
FunctionCalls.call(vscode.commands.executeCommand, "undo");`,
            file,
            [],
        );

        Vitest.expect(bound).toContain(
            `FunctionCalls.call(FunctionCalls.remoteModule<typeof vscode>("vscode").commands.executeCommand, "undo");`,
        );
    });

    Vitest.it("a call names its own file for what that file exports", () => {
        const file = path.resolve("extension/webview/buttons.ts");

        const bound = BindCalls.bindCalls(
            `import * as FunctionCalls from "../messaging/function_calls";
export const files = new Files();
FunctionCalls.call(files.save, "a.author");`,
            file,
            [],
        );

        Vitest.expect(bound).toContain(
            `FunctionCalls.call(FunctionCalls.remoteModule<{ files: typeof files }>("extension/webview/buttons").files.save, "a.author");`,
        );
    });

    Vitest.it("an inbound channel gets every module the callers call", () => {
        const temporaryFolder = os.tmpdir();
        const callers = fs.mkdtempSync(path.join(temporaryFolder, "callers-"));
        const functionCalls = path.resolve(
            "extension/messaging/function_calls",
        );
        fs.writeFileSync(
            path.join(callers, "buttons.ts"),
            `import * as FunctionCalls from "${functionCalls}";
import * as vscode from "vscode";
FunctionCalls.call(vscode.commands.executeCommand, "undo");`,
        );
        const file = path.resolve("extension/vscode_runtime/panel.ts");

        const bound = BindCalls.bindCalls(
            `import * as FunctionCalls from "../messaging/function_calls";
FunctionCalls.bindInboundChannel(panel.webview);`,
            file,
            [callers],
        );

        fs.rmSync(callers, { recursive: true });
        Vitest.expect(bound).toBe(
            `import * as CalledModule0 from "vscode"; import * as FunctionCalls from "../messaging/function_calls";
FunctionCalls.bindInboundChannel(panel.webview, { "vscode": CalledModule0 });`,
        );
    });

    Vitest.it("a module given to one inbound channel is only there", () => {
        const temporaryFolder = os.tmpdir();
        const callers = fs.mkdtempSync(path.join(temporaryFolder, "callers-"));
        const functionCalls = path.resolve(
            "extension/messaging/function_calls",
        );
        fs.writeFileSync(
            path.join(callers, "buttons.ts"),
            `import * as FunctionCalls from "${functionCalls}";
import * as os from "node:os";
import * as vscode from "vscode";
FunctionCalls.call(vscode.commands.executeCommand, "undo");
FunctionCalls.call(os.platform);`,
        );
        const file = path.resolve("extension/vscode_runtime/panel.ts");

        const bound = BindCalls.bindCalls(
            `import * as FunctionCalls from "../messaging/function_calls";
import * as os from "node:os";
FunctionCalls.bindInboundChannel(panel.webview);
FunctionCalls.bindInboundChannel(panel.webview, { os });`,
            file,
            [callers],
        );

        fs.rmSync(callers, { recursive: true });
        Vitest.expect(bound).toBe(
            `import * as CalledModule0 from "vscode"; import * as FunctionCalls from "../messaging/function_calls";
import * as os from "node:os";
FunctionCalls.bindInboundChannel(panel.webview, { "vscode": CalledModule0 });
FunctionCalls.bindInboundChannel(panel.webview, { "node:os": os });`,
        );
    });

    Vitest.it(
        "a function that is not imported or exported cannot be called",
        () => {
            const file = path.resolve("extension/webview/buttons.ts");

            Vitest.expect(
                BindCalls.bindCalls.bind(
                    null,
                    `import * as FunctionCalls from "../messaging/function_calls";
FunctionCalls.call(file.save, "a.author");`,
                    file,
                    [],
                ),
            ).toThrow(
                "extension/webview/buttons.ts:2: file.save is not imported or exported",
            );
        },
    );

    Vitest.it("other code stays as it is", () => {
        const file = path.resolve("extension/webview/buttons.ts");
        const source = `import * as Files from "../vscode_runtime/files";
Files.call(Files.save, "a.author");`;

        const bound = BindCalls.bindCalls(source, file, []);

        Vitest.expect(bound).toBe(source);
    });
});
