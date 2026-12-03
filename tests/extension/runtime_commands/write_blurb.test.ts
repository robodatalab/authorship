import * as Vitest from "vitest";
import { vi } from "vitest";

import * as WriteBlurb from "../../../extension/vscode_runtime/runtime_commands/write_blurb";
import type * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as Storydoc from "authordoc/storydoc";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const A_STORY_WITH_A_BLURB_CELL = `
<!-- cell: blurb id="b1" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("WriteBlurbCommand — writes the blurb", () => {
    Vitest.it(
        "asks the server for a blurb and writes what came back, leaving the file alone",
        async () => {
            const asked: { url: string; body: unknown }[] = [];
            let chaptersRead = 0;
            vi.stubGlobal("fetch", (url: string, sent?: { body: string }) => {
                asked.push({ url, body: sent?.body && JSON.parse(sent.body) });
                const stillReading =
                    url.includes("status") && chaptersRead++ < 1;
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve(
                            url.includes("status")
                                ? {
                                      running: stillReading,
                                      error: null,
                                      text: "A woman loses her name.",
                                      progress: { written: 1, chapters: 2 },
                                  }
                                : { id: "job-1" },
                        ),
                });
            });

            const session = OpenStory.openStory(A_STORY_WITH_A_BLURB_CELL);
            const asItStoodWhenAsked = session.document.text;

            await WriteBlurb.WriteBlurbCommand.deserialize({
                cellId: "b1",
            }).invoke(session);

            Vitest.expect(
                Vscode.files.get(OpenStory.STORY_FILE),
            ).toBeUndefined();
            Vitest.expect(asked[0].url).toContain("/generate/blurb");
            Vitest.expect(asked[0].body).toEqual({
                path: OpenStory.STORY_FILE,
                text: asItStoodWhenAsked,
            });
            Vitest.expect(asked[1].url).toContain(
                "/generate/blurb/status?id=job-1",
            );
            const blurb = session.document.cells[0] as BlurbCell.BlurbCell;
            Vitest.expect(blurb.blurbText).toBe("A woman loses her name.");
            Vitest.expect(OpenStory.sentToThePage).toContainEqual({
                type: "setCellsBeingWritten",
                cellsBeingWritten: { b1: 0 },
            });
            Vitest.expect(OpenStory.sentToThePage).toContainEqual({
                type: "setCellsBeingWritten",
                cellsBeingWritten: { b1: 0.5 },
            });
            Vitest.expect(OpenStory.sentToThePage.at(-1)).toEqual({
                type: "setCellsBeingWritten",
                cellsBeingWritten: {},
            });
        },
    );
});

Vitest.describe("WriteBlurbCommand — while the author keeps working", () => {
    Vitest.it(
        "writes the blurb into the cell even when the document was read again while the job ran",
        async () => {
            const session = OpenStory.openStory(A_STORY_WITH_A_BLURB_CELL);
            let statusAskedFor = 0;
            vi.stubGlobal("fetch", (url: string) => {
                const stillRunning =
                    url.includes("status") && statusAskedFor++ < 1;
                if (stillRunning) {
                    session.modifyDocument((story) => {
                        const storyReadAgain = Storydoc.Document.deserialize(
                            session.document.text,
                            story.path,
                        );
                        return storyReadAgain;
                    });
                }
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve(
                            url.includes("status")
                                ? {
                                      running: stillRunning,
                                      error: null,
                                      text: "A woman loses her name.",
                                      progress: { written: 1, chapters: 2 },
                                  }
                                : { id: "job-1" },
                        ),
                });
            });

            await WriteBlurb.WriteBlurbCommand.deserialize({
                cellId: "b1",
            }).invoke(session);

            const blurb = session.document.cells[0] as BlurbCell.BlurbCell;
            Vitest.expect(blurb.blurbText).toBe("A woman loses her name.");
        },
    );

    Vitest.it(
        "leaves the document alone when the cell it was asked for is not there",
        async () => {
            const asked: string[] = [];
            vi.stubGlobal("fetch", (url: string) => {
                asked.push(url);
                return Promise.resolve({ ok: true, json: () => ({}) });
            });
            const session = OpenStory.openStory(A_STORY_WITH_A_BLURB_CELL);

            await WriteBlurb.WriteBlurbCommand.deserialize({
                cellId: "nowhere",
            }).invoke(session);

            Vitest.expect(asked).toEqual([]);
        },
    );
});
