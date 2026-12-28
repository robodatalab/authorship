import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";
import * as TextReferencesManager from "../../../extension/vscode_runtime/webview_commands/text_references_manager";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";

Vitest.describe("CheckProseCommand — checks the document's prose", () => {
    Vitest.afterEach(() => vi.unstubAllGlobals());

    Vitest.it(
        "draws what the rules found while the model is still reading",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: true,
                        error: null,
                        progress: 0.5,
                        findings: [
                            {
                                cellId: "c2",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 7,
                                wordsInTheCell: "saw",
                                isVisible: true,
                                payload: {
                                    title: "style",
                                    description:
                                        "It reports rather than shows.",
                                    command: null,
                                },
                            },
                        ],
                    }),
                )
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        progress: 1,
                        findings: [
                            {
                                cellId: "c2",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 7,
                                wordsInTheCell: "saw",
                                isVisible: true,
                                payload: {
                                    title: "style",
                                    description:
                                        "It reports rather than shows.",
                                    command: null,
                                },
                            },
                            {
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
                            },
                        ],
                    }),
                );
            vi.stubGlobal("fetch", fetch);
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
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            const textReferencesManager =
                new TextReferencesManager.TextReferencesManager(panel as never);
            session.registerManager(textReferencesManager);

            await new CheckProse.CheckProseCommand().invoke(session);

            const findingsWhileReading =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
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
                        },
                    ],
                });
            const findingsOnceRead =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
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
                        },
                        {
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
                        },
                    ],
                });
            Vitest.expect(sentToThePage).toStrictEqual([
                findingsWhileReading,
                findingsOnceRead,
            ]);
        },
    );
});
