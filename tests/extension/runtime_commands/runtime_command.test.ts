import * as Vitest from "vitest";

import * as FoldCell from "../../../extension/vscode_runtime/runtime_commands/fold_cell";
import * as InvokeNamedCommand from "../../../extension/vscode_runtime/runtime_commands/invoke_named_command";
import * as RuntimeCommand from "../../../extension/vscode_runtime/runtime_commands/runtime_command";

Vitest.describe("deserializing a runtime command", () => {
    Vitest.it.each([
        [
            {
                type: "invoke",
                commandName: "foldCell",
                commandArguments: { cellId: "c1" },
            },
            new InvokeNamedCommand.InvokeNamedCommand(
                new FoldCell.FoldCellCommand("c1", true),
            ),
        ],
    ])("%j", (serialized, expected) => {
        Vitest.expect(
            RuntimeCommand.deserializeRuntimeCommand(serialized),
        ).toStrictEqual(expected);
    });

    Vitest.it("throws for a type no runtime command has", () => {
        Vitest.expect(() =>
            RuntimeCommand.deserializeRuntimeCommand({ type: "something" }),
        ).toThrow('No runtime command has the type "something"');
    });
});
