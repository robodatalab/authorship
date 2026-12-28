import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as WriteBlurb from "../../../extension/vscode_runtime/runtime_commands/write_blurb";
import * as Storydoc from "authordoc/storydoc";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as Vscode from "../vscode";

Vitest.describe("WriteBlurbCommand — writes the blurb", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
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
                    text: "A woman loses her name.",
                    progress: 1,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        await new WriteBlurb.WriteBlurbCommand("b1").invoke(session);

        Vitest.expect(fetch).toHaveBeenNthCalledWith(
            1,
            "http://127.0.0.1:8765/generate/blurb",
            Vitest.expect.objectContaining({
                body: JSON.stringify({
                    path: "/stories/story.author",
                    text: `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
                }),
            }),
        );
    });

    Vitest.it(
        "writes what came back into the blurb, leaving the file alone",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        text: "A woman loses her name.",
                        progress: 1,
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

            await new WriteBlurb.WriteBlurbCommand("b1").invoke(session);

            Vitest.expect(session.document.cellWithId("b1")).toEqual(
                new BlurbCell.BlurbCell("A woman loses her name.", false, "b1"),
            );
            Vitest.expect(Vscode.files.has("/stories/story.author")).toBe(
                false,
            );
        },
    );
});

Vitest.describe("WriteBlurbCommand — while the author keeps working", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it(
        "writes the blurb into the cell even when the document was read again while the job ran",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockImplementationOnce(() => {
                    session.modifyDocument((story) => {
                        const storyReadAgain = Storydoc.Document.deserialize(
                            `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
                            story.path,
                        );
                        return storyReadAgain;
                    });
                    return Promise.resolve(
                        Response.json({
                            running: true,
                            error: null,
                            text: "",
                            progress: 0.5,
                        }),
                    );
                })
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        text: "A woman loses her name.",
                        progress: 1,
                    }),
                );
            vi.stubGlobal("fetch", fetch);

            await new WriteBlurb.WriteBlurbCommand("b1").invoke(session);

            Vitest.expect(session.document.cellWithId("b1")).toEqual(
                new BlurbCell.BlurbCell("A woman loses her name.", false, "b1"),
            );
        },
    );

    Vitest.it(
        "asks the server for nothing when the cell it was asked for is not there",
        async () => {
            const fetch = vi.fn();
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

            await new WriteBlurb.WriteBlurbCommand("nowhere").invoke(session);

            Vitest.expect(fetch).not.toHaveBeenCalled();
        },
    );
});
