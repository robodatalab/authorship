import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as CommandSerialization from "../../../extension/messaging/command_serialization";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as ApplyDiff from "../../../extension/vscode_runtime/runtime_commands/apply_diff";

Vitest.describe("ApplyDiffCommand", () => {
    Vitest.it("makes the author's change to the document of the session", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

1 2 3
`,
        );
        const diff = new Diff.AuthorDocDiff([
            new CellTextChanged.CellTextChanged("c1", 5, "", " 4"),
        ]);
        const message = CommandSerialization.serializeCommand(
            new ApplyDiff.ApplyDiffCommand(diff),
        );

        const command =
            CommandSerialization.deserializeCommand<ApplyDiff.ApplyDiffCommand>(
                message,
            );
        command.invoke(session);

        Vitest.expect(session.document.serialize()).toBe(
            `<!-- cell: markdown id="c1" -->

1 2 3 4
`,
        );
    });
});
