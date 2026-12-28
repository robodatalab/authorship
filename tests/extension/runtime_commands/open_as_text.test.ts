import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as OpenAsText from "../../../extension/vscode_runtime/runtime_commands/open_as_text";
import * as Vscode from "../vscode";

Vitest.describe("OpenAsTextCommand — opens the document as text", () => {
    Vitest.beforeEach(() => {
        Vscode.executedCommands.length = 0;
    });

    Vitest.it(
        "asks the editor to open the same file with the plain text editor",
        () => {
            new OpenAsText.OpenAsTextCommand().invoke(
                AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
                ),
            );
            Vitest.expect(Vscode.executedCommands).toEqual(["vscode.openWith"]);
        },
    );
});
