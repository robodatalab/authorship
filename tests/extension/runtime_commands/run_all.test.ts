import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as RunAll from "../../../extension/vscode_runtime/runtime_commands/run_all";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import type * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";

Vitest.describe("RunAllCommand — runs every cell that writes itself", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it("writes each of them and leaves the others alone", async () => {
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
            )
            .mockResolvedValueOnce(Response.json({ id: "job-2" }))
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

<!-- cell: blurb id="b2" -->

<!-- cell: contents id="toc" -->

<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`,
        );

        await new RunAll.RunAllCommand().invoke(session);

        const tableOfContents = session.document.cellWithId(
            "toc",
        ) as TableOfContentsCell.TableOfContentsCell;
        Vitest.expect(session.document.cellWithId("b1")).toEqual(
            new BlurbCell.BlurbCell("A woman loses her name.", false, "b1"),
        );
        Vitest.expect(session.document.cellWithId("b2")).toEqual(
            new BlurbCell.BlurbCell("A woman loses her name.", false, "b2"),
        );
        Vitest.expect(tableOfContents.tableOfContentsText).toBe("1. One");
        Vitest.expect(session.document.cellWithId("c2")).toEqual(
            new MarkdownCell.MarkdownCell("She saw the door.", false, "c2"),
        );
    });

    Vitest.it("runs nothing at all when no cell writes itself", async () => {
        const fetch = vi.fn();
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        await new RunAll.RunAllCommand().invoke(session);

        Vitest.expect(fetch).not.toHaveBeenCalled();
    });
});

Vitest.describe("RunAllCommand — while it runs", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it(
        "leaves a cell the author added afterwards for another run",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: blurb id="b1" -->

<!-- cell: blurb id="b2" -->

<!-- cell: contents id="toc" -->

<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`,
            );
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockImplementationOnce(() => {
                    session.modifyDocument((story) => {
                        const blurbAdded = new BlurbCell.BlurbCell(
                            "",
                            false,
                            "b3",
                        );
                        story.setCells([...story.cells, blurbAdded]);
                        return story;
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
                )
                .mockResolvedValueOnce(Response.json({ id: "job-2" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        text: "A woman loses her name.",
                        progress: 1,
                    }),
                );
            vi.stubGlobal("fetch", fetch);

            await new RunAll.RunAllCommand().invoke(session);

            Vitest.expect(session.document.cellWithId("b2")).toEqual(
                new BlurbCell.BlurbCell("A woman loses her name.", false, "b2"),
            );
            Vitest.expect(session.document.cellWithId("b3")).toEqual(
                new BlurbCell.BlurbCell("", false, "b3"),
            );
        },
    );

    Vitest.it("passes over a cell the author deleted afterwards", async () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: blurb id="b1" -->

<!-- cell: blurb id="b2" -->

<!-- cell: contents id="toc" -->

<!-- cell: chapter id="c1" title="One" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`,
        );
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))
            .mockImplementationOnce(() => {
                session.modifyDocument((story) => {
                    const [firstBlurb, , tableOfContents, chapter, prose] =
                        story.cells;
                    story.setCells([
                        firstBlurb,
                        tableOfContents,
                        chapter,
                        prose,
                    ]);
                    return story;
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

        await new RunAll.RunAllCommand().invoke(session);

        const tableOfContents = session.document.cellWithId(
            "toc",
        ) as TableOfContentsCell.TableOfContentsCell;
        Vitest.expect(session.document.cellWithId("b2")).toBeUndefined();
        Vitest.expect(tableOfContents.tableOfContentsText).toBe("1. One");
    });
});
