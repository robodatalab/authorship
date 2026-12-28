import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as ExportEpub from "../../../extension/vscode_runtime/runtime_commands/export_epub";
import * as Vscode from "../vscode";

Vitest.describe("ExportEpubCommand — exports the document as an EPUB", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
        Vscode.shownMessages.length = 0;
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it(
        "asks the server to bind the document, writing nothing itself",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(
                    Response.json({ path: "/stories/story.epub" }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );

            await new ExportEpub.ExportEpubCommand().invoke(session);

            Vitest.expect(fetch).toHaveBeenNthCalledWith(
                1,
                "http://127.0.0.1:8765/export/epub",
                Vitest.expect.objectContaining({
                    body: JSON.stringify({
                        path: "/stories/story.author",
                        text: `<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
                        force: false,
                    }),
                }),
            );
            Vitest.expect(Vscode.files.has("/stories/story.author")).toBe(
                false,
            );
            Vitest.expect(Vscode.shownMessages).toContain(
                "Exported story.epub",
            );
        },
    );

    Vitest.it(
        "tells the author when the server refuses the export",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(
                    Response.json(
                        { detail: "no model is serving" },
                        { status: 500 },
                    ),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );

            await new ExportEpub.ExportEpubCommand().invoke(session);

            Vitest.expect(Vscode.shownMessages[0]).toContain(
                "no model is serving",
            );
        },
    );
});
