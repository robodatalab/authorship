import * as Vitest from "vitest";

import * as FoldCell from "../../../extension/vscode_runtime/runtime_commands/fold_cell";
import * as InvokeNamedCommand from "../../../extension/vscode_runtime/runtime_commands/invoke_named_command";
import * as RuntimeCommand from "../../../extension/vscode_runtime/runtime_commands/runtime_command";
import * as SendDocument from "../../../extension/vscode_runtime/runtime_commands/send_document";
import * as SetCellBeingEdited from "../../../extension/vscode_runtime/runtime_commands/set_cell_being_edited";
import * as TypeInCell from "../../../extension/vscode_runtime/runtime_commands/type_in_cell";

Vitest.describe("deserializing a runtime command", () => {
    Vitest.it.each([
        [{ type: "ready" }, new SendDocument.SendDocumentCommand()],
        [
            { type: "typed", cellId: "c1", markdown: "She saw the door." },
            new TypeInCell.TypeInCellCommand("c1", "She saw the door."),
        ],
        [
            { type: "editing", cellId: "c1" },
            new SetCellBeingEdited.SetCellBeingEditedCommand("c1"),
        ],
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
