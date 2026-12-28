import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as WriteStorySoFar from "../../../extension/vscode_runtime/runtime_commands/write_story_so_far";
import * as Storydoc from "authordoc/storydoc";
import type * as RecapCell from "authordoc/storydoc/cells/recap_cell";
import * as Vscode from "../vscode";

Vitest.describe("WriteStorySoFarCommand — writes the story so far", () => {
    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
    });
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("sends the server the documents to summarise", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))

            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    text: "She had lost her name.",
                    progress: 1,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->
`,
        );

        await new WriteStorySoFar.WriteStorySoFarCommand("r1").invoke(session);

        Vitest.expect(fetch).toHaveBeenNthCalledWith(
            1,
            "http://127.0.0.1:8765/generate/recap",
            Vitest.expect.objectContaining({
                body: JSON.stringify({
                    path: "/stories/story.author",
                    text: `<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->
`,
                    documents: ["parts/part_1.author", "parts/part_2.author"],
                }),
            }),
        );
    });

    Vitest.it("writes what came back into the cell", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))

            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    text: "She had lost her name.",
                    progress: 1,
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->
`,
        );

        await new WriteStorySoFar.WriteStorySoFarCommand("r1").invoke(session);

        const recap = session.document.cellWithId("r1") as RecapCell.RecapCell;
        Vitest.expect(recap.recapText).toBe("She had lost her name.");
    });

    Vitest.it(
        "asks for the documents rather than the server when the cell names none",
        async () => {
            const fetch = vi.fn();
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: recap id="r1" -->
`,
            );

            await new WriteStorySoFar.WriteStorySoFarCommand("r1").invoke(
                session,
            );

            Vitest.expect(fetch).not.toHaveBeenCalled();
            Vitest.expect(Vscode.shownMessages[0]).toContain(
                "Name the documents",
            );
        },
    );
});

Vitest.describe(
    "WriteStorySoFarCommand — while the author keeps working",
    () => {
        Vitest.afterEach(() => vi.unstubAllGlobals());

        Vitest.it(
            "writes it into the cell even when the document was read again while the job ran",
            async () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->
`,
                );
                const fetch = vi
                    .fn()
                    .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                    .mockImplementationOnce(() => {
                        session.modifyDocument((story) => {
                            const storyReadAgain =
                                Storydoc.Document.deserialize(
                                    `<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->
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
                            text: "She had lost her name.",
                            progress: 1,
                        }),
                    );
                vi.stubGlobal("fetch", fetch);

                await new WriteStorySoFar.WriteStorySoFarCommand("r1").invoke(
                    session,
                );

                const recap = session.document.cellWithId(
                    "r1",
                ) as RecapCell.RecapCell;
                Vitest.expect(recap.recapText).toBe("She had lost her name.");
            },
        );
    },
);
