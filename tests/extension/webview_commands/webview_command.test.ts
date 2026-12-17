import * as Vitest from "vitest";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";

Vitest.describe("deserializing a webview command", () => {
    Vitest.it("throws for a type no webview command has", () => {
        Vitest.expect(() =>
            WebviewCommand.deserializeWebviewCommand(
                '{"type":"SomethingWebviewCommand","fields":{}}',
            ),
        ).toThrow('No command is registered as "SomethingWebviewCommand"');
    });
});
