import * as Vitest from "vitest";

import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";
import "../../../extension/vscode_runtime/extension";
import * as RuntimeAction from "../../../extension/webview/controllers/runtime_action";
import * as RenderedDocument from "../../../extension/webview/controllers/document/rendered_document";

Vitest.describe("RuntimeAction", () => {
    Vitest.it("asks the runtime for commands the runtime can execute", () => {
        const commandNames: string[] = [];
        RenderedDocument.connect(
            {
                executeMessageReceivedFromVscodeRuntime: () => undefined,
            } as never,
            (message) => {
                const command = CommandSerialization.deserializeCommand(
                    message as string,
                );
                commandNames.push(command.constructor.name);
            },
        );

        for (const action of RuntimeAction.DOCUMENT_ACTIONS) {
            action.run();
        }

        Vitest.expect(commandNames).toEqual([
            "RunAllCommand",
            "CheckProseCommand",
            "FixStyleCommand",
            "ImportMarkdownCommand",
            "ExportMarkdownCommand",
            "ExportEpubCommand",
            "DivideIntoPartsCommand",
            "OpenAsTextCommand",
        ]);
    });
});
