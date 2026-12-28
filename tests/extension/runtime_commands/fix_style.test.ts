import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as FixStyle from "../../../extension/vscode_runtime/runtime_commands/fix_style";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Vscode from "../vscode";

Vitest.describe("FixStyleCommand — the pass over the whole manuscript", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("sends the document to the server", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    leftAlone: [],
                    sections: [],
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        await new FixStyle.FixStyleCommand().invoke(session);

        Vitest.expect(fetch).toHaveBeenNthCalledWith(
            1,
            "http://127.0.0.1:8765/fix/style",
            Vitest.expect.objectContaining({
                body: JSON.stringify({
                    path: "/stories/story.author",
                    text: `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                }),
            }),
        );
    });

    Vitest.it(
        "puts each corrected section in the cell it came from",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        leftAlone: [],
                        sections: [
                            { cellId: "c1", source: "She opened the door." },
                            { cellId: "c2", source: "The bell rang." },
                        ],
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );

            await new FixStyle.FixStyleCommand().invoke(session);

            Vitest.expect(session.document.cellWithId("c1")).toEqual(
                new MarkdownCell.MarkdownCell(
                    "She opened the door.",
                    false,
                    "c1",
                ),
            );
            Vitest.expect(session.document.cellWithId("c2")).toEqual(
                new MarkdownCell.MarkdownCell("The bell rang.", false, "c2"),
            );
        },
    );

    Vitest.it(
        "names the sections it left as the author wrote them",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        leftAlone: [
                            {
                                opening: "She saw the door.",
                                why: "it came back mid-sentence",
                            },
                        ],
                        sections: [{ cellId: "c2", source: "The bell rang." }],
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );

            await new FixStyle.FixStyleCommand().invoke(session);

            Vitest.expect(session.document.cellWithId("c1")).toEqual(
                new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
            );
            Vitest.expect(Vscode.shownMessages).toEqual([
                "One section was left as you wrote it: “She saw the door.…” — it came back mid-sentence",
            ]);
        },
    );

    Vitest.it("says why the pass stopped", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: "the model is not serving",
                    leftAlone: [],
                    sections: [],
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        await new FixStyle.FixStyleCommand().invoke(session);

        Vitest.expect(Vscode.shownMessages).toEqual([
            "Cannot fix the style — the model is not serving",
        ]);
    });
});
