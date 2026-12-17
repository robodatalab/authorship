import * as Vitest from "vitest";
import { vi } from "vitest";

import * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";
import * as HighlightManager from "../../../extension/vscode_runtime/highlights/highlight_manager";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";
import * as OpenStory from "./open_story";

const A_STYLE_ERROR = {
    cellId: "c2",
    startCharacterOffsetInCell: 4,
    endCharacterOffsetInCell: 7,
    wordsInTheCell: "saw",
    isVisible: true,
    payload: {
        title: "style",
        description: "It reports rather than shows.",
        command: null,
    },
};

const A_GRAMMAR_ERROR = {
    cellId: "c3",
    startCharacterOffsetInCell: 0,
    endCharacterOffsetInCell: 2,
    wordsInTheCell: "He",
    isVisible: true,
    payload: {
        title: "grammar",
        description: "He hear the bell.",
        command: {
            title: "Fix It",
            message: {
                type: "fixProse",
                cellId: "c3",
                startCharacterOffsetInCell: 0,
                endCharacterOffsetInCell: 2,
                correctVersion: "He heard",
            },
        },
    },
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
                                      progress: stillReading ? 0.5 : 1,
                                      findings: stillReading
                                          ? [A_STYLE_ERROR]
                                          : [A_STYLE_ERROR, A_GRAMMAR_ERROR],
                                  }
                                : { id: "job-1" },
                        ),
                });
            });
            const sentToThePage: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: string) => {
                        const commandSent =
                            WebviewCommand.deserializeWebviewCommand(message);
                        sentToThePage.push(commandSent);
                    },
                },
            };
            const session = OpenStory.storyOfThreeCells();
            const highlightManager = new HighlightManager.HighlightManager(
                panel as never,
            );
            session.registerManager(highlightManager);

            await new CheckProse.CheckProseCommand().invoke(session);

            Vitest.expect(asked[0]).toContain("/check/errors");
            Vitest.expect(asked[1]).toContain("/check/errors/status?id=job-1");
            const findingsWhileReading =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [A_STYLE_ERROR],
                });
            const findingsOnceRead =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [A_STYLE_ERROR, A_GRAMMAR_ERROR],
                });
            Vitest.expect(sentToThePage).toStrictEqual([
                findingsWhileReading,
                findingsOnceRead,
            ]);
        },
    );
});
