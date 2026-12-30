import * as Vitest from "vitest";

import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";
import * as VscodeCommandExecutor from "../../../extension/messaging/vscode_command_executor";
import * as Vscode from "../vscode";

interface Notebook {
    pages: string[];
}

Vitest.describe("VsCodeCommandExecutor", () => {
    @CommandSerialization.registerCommand
    class AddPageCommand implements VscodeCommandExecutor.RuntimeCommand<Notebook> {
        constructor(private readonly page: string) {}

        invoke(notebook: Notebook): void {
            notebook.pages.push(this.page);
        }
    }

    class TearPageCommand implements VscodeCommandExecutor.RuntimeCommand<Notebook> {
        invoke(_notebook: Notebook): void {
            throw new Error("The page does not tear.");
        }
    }

    Vitest.it("runs a command on the target it was created for", async () => {
        const notebook: Notebook = { pages: [] };
        const log = Vscode.window.createOutputChannel("Notebooks");
        const commandQueue = new VscodeCommandExecutor.VsCodeCommandExecutor(
            notebook,
            log as never,
        );

        await commandQueue.send(new AddPageCommand("first"));

        Vitest.expect(notebook.pages).toEqual(["first"]);
    });

    Vitest.it(
        "runs a sent command in the next tick, once everything the sender started has finished",
        async () => {
            const notebook: Notebook = { pages: [] };
            const log = Vscode.window.createOutputChannel("Notebooks");
            const commandQueue =
                new VscodeCommandExecutor.VsCodeCommandExecutor(
                    notebook,
                    log as never,
                );

            const commandRun = commandQueue.send(
                new AddPageCommand("the command runs"),
            );
            const senderFinished = Promise.resolve().then(() => {
                notebook.pages.push("the sender finishes");
            });
            await senderFinished;
            await commandRun;

            Vitest.expect(notebook.pages).toEqual([
                "the sender finishes",
                "the command runs",
            ]);
        },
    );

    Vitest.it(
        "runs the command a message from the webview carries",
        async () => {
            const notebook: Notebook = { pages: [] };
            const log = Vscode.window.createOutputChannel("Notebooks");
            const commandQueue =
                new VscodeCommandExecutor.VsCodeCommandExecutor(
                    notebook,
                    log as never,
                );

            commandQueue.deserializeAndExecuteMessage(
                '{"type":"AddPageCommand","fields":{"page":"first"}}',
            );
            await commandQueue.send(new AddPageCommand("second"));

            Vitest.expect(notebook.pages).toEqual(["first", "second"]);
        },
    );

    Vitest.it("runs the commands after one that fails", async () => {
        const notebook: Notebook = { pages: [] };
        const log = Vscode.window.createOutputChannel("Notebooks");
        const commandQueue = new VscodeCommandExecutor.VsCodeCommandExecutor(
            notebook,
            log as never,
        );

        const failedCommand = commandQueue.send(new TearPageCommand());
        const nextCommand = commandQueue.send(new AddPageCommand("next"));

        await Vitest.expect(failedCommand).rejects.toThrow(
            "The page does not tear.",
        );
        await nextCommand;
        Vitest.expect(notebook.pages).toEqual(["next"]);
    });
});
