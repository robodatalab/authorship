import * as Vitest from "vitest";

import * as CommandSerialization from "../../../extension/messaging/command_serialization";
import * as FoldCell from "../../../extension/vscode_runtime/runtime_commands/fold_cell";
import * as SetWordCounts from "../../../extension/vscode_runtime/webview_commands/set_word_counts";

Vitest.describe("serializing a command", () => {
    Vitest.it("writes a runtime command as its type and its fields", () => {
        const command = new FoldCell.FoldCellCommand("c1", true);

        const text = CommandSerialization.serializeCommand(command);

        Vitest.expect(text).toBe(
            '{"type":"FoldCellCommand","fields":{"cellId":"c1","folded":true}}',
        );
    });

    Vitest.it("writes a webview command as its type and its fields", () => {
        const command = new SetWordCounts.SetWordCountsWebviewCommand(
            { c1: 4 },
            4,
        );

        const text = CommandSerialization.serializeCommand(command);

        Vitest.expect(text).toBe(
            '{"type":"SetWordCountsWebviewCommand","fields":{"wordsInEverySection":{"c1":4},"wordsInTheDocument":4}}',
        );
    });
});

Vitest.describe("deserializing a command", () => {
    Vitest.it("rebuilds the runtime command its text was written from", () => {
        const text =
            '{"type":"FoldCellCommand","fields":{"cellId":"c1","folded":true}}';

        const command = CommandSerialization.deserializeCommand(text);

        Vitest.expect(command).toStrictEqual(
            new FoldCell.FoldCellCommand("c1", true),
        );
    });

    Vitest.it("rebuilds the webview command its text was written from", () => {
        const text =
            '{"type":"SetWordCountsWebviewCommand","fields":{"wordsInEverySection":{"c1":4},"wordsInTheDocument":4}}';

        const command = CommandSerialization.deserializeCommand(text);

        Vitest.expect(command).toStrictEqual(
            new SetWordCounts.SetWordCountsWebviewCommand({ c1: 4 }, 4),
        );
    });

    Vitest.it("throws for a type no command is registered as", () => {
        const text = '{"type":"SomethingCommand","fields":{}}';

        Vitest.expect(() =>
            CommandSerialization.deserializeCommand(text),
        ).toThrow('No command is registered as "SomethingCommand"');
    });
});
