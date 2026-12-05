import * as Vitest from "vitest";

import * as ExportMarkdown from "../../../extension/vscode_runtime/runtime_commands/export_markdown";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

Vitest.describe(
    "ExportMarkdownCommand — exports the document as markdown",
    () => {
        Vitest.it(
            "writes one markdown manuscript beside the document",
            async () => {
                await new ExportMarkdown.ExportMarkdownCommand().invoke(
                    OpenStory.storyOfThreeCells(),
                );

                const manuscript = Vscode.files.get("/stories/story.md") ?? "";
                Vitest.expect(manuscript).toContain("# One");
                Vitest.expect(manuscript).toContain("She saw the door.");
                Vitest.expect(manuscript).not.toContain("<!-- cell:");
            },
        );
    },
);
