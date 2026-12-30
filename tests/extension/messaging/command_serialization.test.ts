import * as Vitest from "vitest";

import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";

Vitest.describe("a registered command", () => {
    @CommandSerialization.registerCommand
    class RenameFileCommand {
        constructor(
            readonly fileId: string,
            readonly name: string,
        ) {}
    }

    Vitest.it("is written as its type and its fields", () => {
        const command = new RenameFileCommand("f1", "notes");

        const text = CommandSerialization.serializeCommand(command);

        Vitest.expect(text).toBe(
            '{"type":"RenameFileCommand","fields":{"fileId":"f1","name":"notes"}}',
        );
    });

    Vitest.it("is rebuilt from the text it was written as", () => {
        const text =
            '{"type":"RenameFileCommand","fields":{"fileId":"f1","name":"notes"}}';

        const command = CommandSerialization.deserializeCommand(text);

        Vitest.expect(command).toStrictEqual(
            new RenameFileCommand("f1", "notes"),
        );
    });
});

Vitest.describe("a command that is not registered", () => {
    class DeleteFileCommand {
        constructor(readonly fileId: string) {}
    }

    Vitest.it("is refused when it is written", () => {
        const command = new DeleteFileCommand("f1");

        Vitest.expect(() =>
            CommandSerialization.serializeCommand(command),
        ).toThrow('No command is registered as "DeleteFileCommand"');
    });

    Vitest.it("is refused when it is read", () => {
        const text = '{"type":"DeleteFileCommand","fields":{"fileId":"f1"}}';

        Vitest.expect(() =>
            CommandSerialization.deserializeCommand(text),
        ).toThrow('No command is registered as "DeleteFileCommand"');
    });
});
