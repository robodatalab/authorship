import * as Vitest from "vitest";
import { vi } from "vitest";

import * as WriteStorySoFar from "../../../extension/vscode_runtime/runtime_commands/write_story_so_far";
import type * as RecapCell from "authordoc/storydoc/cells/recap_cell";
import * as Storydoc from "authordoc/storydoc";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const A_STORY_SO_FAR_THAT_NAMES_ITS_DOCUMENTS =
    '<!-- cell: recap id="r1" documents="parts/part_1.author, parts/part_2.author" -->\n';

const A_STORY_SO_FAR_THAT_NAMES_NONE = '<!-- cell: recap id="r1" -->\n';

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("WriteStorySoFarCommand — writes the story so far", () => {
    Vitest.it(
        "names the documents to summarise and writes what came back",
        async () => {
            const asked: { url: string; body: unknown }[] = [];
            vi.stubGlobal("fetch", (url: string, sent?: { body: string }) => {
                asked.push({ url, body: sent?.body && JSON.parse(sent.body) });
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve(
                            url.includes("status")
                                ? {
                                      running: false,
                                      error: null,
                                      text: "She had lost her name.",
                                      progress: { written: 2, chapters: 2 },
                                  }
                                : { id: "job-1" },
                        ),
                });
            });

            const session = OpenStory.openStory(
                A_STORY_SO_FAR_THAT_NAMES_ITS_DOCUMENTS,
            );
            const asItStoodWhenAsked = session.document.text;

            await WriteStorySoFar.WriteStorySoFarCommand.deserialize({
                cellId: "r1",
            }).invoke(session);

            Vitest.expect(asked[0].url).toContain("/generate/recap");
            Vitest.expect(asked[0].body).toEqual({
                path: OpenStory.STORY_FILE,
                text: asItStoodWhenAsked,
                documents: ["parts/part_1.author", "parts/part_2.author"],
            });
            Vitest.expect(asked[1].url).toContain(
                "/generate/recap/status?id=job-1",
            );
            const recap = session.document.cells[0] as RecapCell.RecapCell;
            Vitest.expect(recap.recapText).toBe("She had lost her name.");
        },
    );

    Vitest.it(
        "asks for the documents rather than the server when the cell names none",
        async () => {
            const asked: string[] = [];
            vi.stubGlobal("fetch", (url: string) => {
                asked.push(url);
                return Promise.resolve({ ok: true, json: () => ({}) });
            });

            const session = OpenStory.openStory(A_STORY_SO_FAR_THAT_NAMES_NONE);

            await WriteStorySoFar.WriteStorySoFarCommand.deserialize({
                cellId: "r1",
            }).invoke(session);

            Vitest.expect(asked).toEqual([]);
            Vitest.expect(Vscode.shownMessages[0]).toContain(
                "Name the documents",
            );
        },
    );
});

Vitest.describe(
    "WriteStorySoFarCommand — while the author keeps working",
    () => {
        Vitest.it(
            "writes it into the cell even when the document was read again while the job ran",
            async () => {
                const session = OpenStory.openStory(
                    A_STORY_SO_FAR_THAT_NAMES_ITS_DOCUMENTS,
                );
                let statusAskedFor = 0;
                vi.stubGlobal("fetch", (url: string) => {
                    const stillRunning =
                        url.includes("status") && statusAskedFor++ < 1;
                    if (stillRunning) {
                        session.modifyDocument((story) => {
                            const storyReadAgain =
                                Storydoc.Document.deserialize(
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
                                          text: "She had lost her name.",
                                          progress: { written: 1, chapters: 2 },
                                      }
                                    : { id: "job-1" },
                            ),
                    });
                });

                await WriteStorySoFar.WriteStorySoFarCommand.deserialize({
                    cellId: "r1",
                }).invoke(session);

                const recap = session.document.cells[0] as RecapCell.RecapCell;
                Vitest.expect(recap.recapText).toBe("She had lost her name.");
            },
        );
    },
);
