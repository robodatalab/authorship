import * as Vitest from "vitest";
import { vi } from "vitest";

import * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";
import * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as OpenStory from "./open_story";

const A_STYLE_ERROR = {
    cellId: "c2",
    startCharacterOffsetInCell: 4,
    endCharacterOffsetInCell: 7,
    wordsInTheCell: "saw",
    isVisible: true,
    ruleThatFoundTheError: "filter-word",
    isAnErrorOf: "style",
    reasonForError: "It reports rather than shows.",
    correctVersion: "",
};

const A_GRAMMAR_ERROR = {
    cellId: "c3",
    startCharacterOffsetInCell: 0,
    endCharacterOffsetInCell: 2,
    wordsInTheCell: "He",
    isVisible: true,
    ruleThatFoundTheError: "grammar:agreement",
    isAnErrorOf: "grammar",
    reasonForError: "He hear the bell.",
    correctVersion: "He heard",
};

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("CheckProseCommand — checks the document's prose", () => {
    Vitest.it(
        "draws what the rules found while the model is still reading",
        async () => {
            const asked: string[] = [];
            let polls = 0;
            vi.stubGlobal("fetch", (url: string) => {
                asked.push(url);
                const stillReading = url.includes("status") && polls++ === 0;
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve(
                            url.includes("status")
                                ? {
                                      running: stillReading,
                                      error: null,
                                      findings: stillReading
                                          ? [A_STYLE_ERROR]
                                          : [A_STYLE_ERROR, A_GRAMMAR_ERROR],
                                  }
                                : { id: "job-1" },
                        ),
                });
            });

            const session = OpenStory.storyOfThreeCells();

            await new CheckProse.CheckProseCommand().invoke(session);

            Vitest.expect(asked[0]).toContain("/check/errors");
            Vitest.expect(asked[1]).toContain("/check/errors/status?id=job-1");
            Vitest.expect(OpenStory.sentToThePage).toEqual([
                { type: "setProseErrors", proseErrors: [A_STYLE_ERROR] },
                {
                    type: "setProseErrors",
                    proseErrors: [A_STYLE_ERROR, A_GRAMMAR_ERROR],
                },
            ]);
        },
    );
});
