import * as Vitest from "vitest";
import { vi } from "vitest";

import * as RunAll from "../../../extension/vscode_runtime/runtime_commands/run_all";
import * as BlurbCell from "authordoc/cells/blurb_cell";
import * as OpenStory from "./open_story";

const A_STORY_OF_TWO_BLURBS_AND_A_TABLE_OF_CONTENTS = `
<!-- cell: blurb id="b1" -->

<!-- cell: blurb id="b2" -->

<!-- cell: contents id="toc" -->

<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.
`;

function serverThatWritesEveryBlurb(
    whileTheFirstBlurbIsWritten: () => void = () => undefined,
): string[] {
    const asked: string[] = [];
    let statusAskedFor = 0;
    vi.stubGlobal("fetch", (url: string) => {
        asked.push(url);
        const stillRunning = url.includes("status") && statusAskedFor++ < 1;
        if (stillRunning) {
            whileTheFirstBlurbIsWritten();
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
                              progress: { written: 1, chapters: 1 },
                          }
                        : { id: "job-1" },
                ),
        });
    });
    return asked;
}

function blurbsAsked(asked: string[]): number {
    return asked.filter((url) => url.endsWith("/generate/blurb")).length;
}

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("RunAllCommand — runs every cell that writes itself", () => {
    Vitest.it("writes each of them and leaves the others alone", async () => {
        const asked = serverThatWritesEveryBlurb();
        const session = OpenStory.openStory(
            A_STORY_OF_TWO_BLURBS_AND_A_TABLE_OF_CONTENTS,
        );

        await new RunAll.RunAllCommand().invoke(session);

        Vitest.expect(blurbsAsked(asked)).toBe(2);
        Vitest.expect(session.document.cellWithId("b1")?.source).toBe(
            "A woman loses her name.",
        );
        Vitest.expect(session.document.cellWithId("b2")?.source).toBe(
            "A woman loses her name.",
        );
        Vitest.expect(session.document.cellWithId("toc")?.source).toBe(
            "1. One",
        );
        Vitest.expect(session.document.cellWithId("c2")?.source).toBe(
            "She saw the door.",
        );
    });

    Vitest.it("runs nothing at all when no cell writes itself", async () => {
        const asked = serverThatWritesEveryBlurb();
        const session = OpenStory.openStory(
            '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
        );

        await new RunAll.RunAllCommand().invoke(session);

        Vitest.expect(asked).toEqual([]);
    });
});

Vitest.describe("RunAllCommand — while it runs", () => {
    Vitest.it(
        "leaves a cell the author added afterwards for another run",
        async () => {
            const session = OpenStory.openStory(
                A_STORY_OF_TWO_BLURBS_AND_A_TABLE_OF_CONTENTS,
            );
            const asked = serverThatWritesEveryBlurb(() =>
                session.changeTheDocument((story) => {
                    const tableOfContentsAt = story.cells.findIndex(
                        (cell) => cell.uniqueId === "toc",
                    );
                    const blurbAdded = new BlurbCell.BlurbCell(
                        "",
                        false,
                        null,
                        "b3",
                    );
                    const cells = [...story.cells];
                    cells.splice(tableOfContentsAt, 0, blurbAdded);
                    const storyWithTheBlurb = story.withCells(cells);
                    return storyWithTheBlurb;
                }),
            );

            await new RunAll.RunAllCommand().invoke(session);

            Vitest.expect(blurbsAsked(asked)).toBe(2);
            Vitest.expect(session.document.cellWithId("b3")?.source).toBe("");
        },
    );

    Vitest.it("passes over a cell the author deleted afterwards", async () => {
        const session = OpenStory.openStory(
            A_STORY_OF_TWO_BLURBS_AND_A_TABLE_OF_CONTENTS,
        );
        const asked = serverThatWritesEveryBlurb(() =>
            session.changeTheDocument((story) => {
                const cellsKept = story.cells.filter(
                    (cell) => cell.uniqueId !== "b2",
                );
                const storyKept = story.withCells(cellsKept);
                return storyKept;
            }),
        );

        await new RunAll.RunAllCommand().invoke(session);

        Vitest.expect(blurbsAsked(asked)).toBe(1);
        Vitest.expect(session.document.cellWithId("b2")).toBeUndefined();
        Vitest.expect(session.document.cellWithId("toc")?.source).toBe(
            "1. One",
        );
    });
});
