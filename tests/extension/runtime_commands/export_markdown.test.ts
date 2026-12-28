import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as ExportMarkdown from "../../../extension/vscode_runtime/runtime_commands/export_markdown";
import * as Vscode from "../vscode";

Vitest.describe(
    "ExportMarkdownCommand — exports the document as markdown",
    () => {
        Vitest.beforeEach(() => {
            Vscode.files.clear();
        });

        Vitest.it(
            "writes one markdown manuscript beside the document",
            async () => {
                await new ExportMarkdown.ExportMarkdownCommand().invoke(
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

                const manuscript = Vscode.files.get("/stories/story.md") ?? "";
                Vitest.expect(manuscript).toContain("# One");
                Vitest.expect(manuscript).toContain("She saw the door.");
                Vitest.expect(manuscript).not.toContain("<!-- cell:");
            },
        );
    },
);
