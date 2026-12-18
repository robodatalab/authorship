import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../extension/vscode_runtime/author_file_session";
import * as VscodeCommandExecutor from "../../extension/vscode_runtime/vscode_command_executor";
import * as Vscode from "./vscode";

Vitest.describe("VsCodeCommandExecutor", () => {
    Vitest.it(
        "runs a sent command in the next tick, once everything the sender started has finished",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            const log = Vscode.window.createOutputChannel("Authorship");
            const commandQueue =
                new VscodeCommandExecutor.VsCodeCommandExecutor(
                    session,
                    log as never,
                );
            const whatHappened: string[] = [];
            const command: VscodeCommandExecutor.RuntimeCommand = {
                invoke: () => {
                    whatHappened.push("the command runs");
                },
            };

            const commandRun = commandQueue.send(command);
            const senderFinished = Promise.resolve().then(() => {
                whatHappened.push("the sender finishes");
            });
            await senderFinished;
            await commandRun;

            Vitest.expect(whatHappened).toEqual([
                "the sender finishes",
                "the command runs",
            ]);
        },
    );
});
