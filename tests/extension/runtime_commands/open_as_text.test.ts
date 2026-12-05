import * as Vitest from "vitest";

import * as OpenAsText from "../../../extension/vscode_runtime/runtime_commands/open_as_text";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

Vitest.describe("OpenAsTextCommand — opens the document as text", () => {
    Vitest.it(
        "asks the editor to open the same file with the plain text editor",
        () => {
            new OpenAsText.OpenAsTextCommand().invoke(
                OpenStory.storyOfThreeCells(),
            );
            Vitest.expect(Vscode.executedCommands).toEqual(["vscode.openWith"]);
        },
    );
});
