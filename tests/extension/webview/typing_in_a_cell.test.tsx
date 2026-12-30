import * as Vitest from "vitest";
import * as monaco from "monaco-editor/editor/editor.api";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as vscode from "vscode";

import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import type * as ApplyDiff from "../../../extension/vscode_runtime/runtime_commands/apply_diff";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as RenderedDocument from "../../../extension/webview/controllers/document/rendered_document";
import * as WebviewCommandExecutor from "../../../extension/webview/webview_command_executor";

Vitest.describe("the author typing in a cell", () => {
    let root: ReactDomClient.Root;
    let session: AuthorFileSession.AuthorFileSession;
    let messagesToTheRuntime: string[];
    let messagesToThePage: string[];
    let deliverToTheRuntime: () => void;
    let deliverToThePage: () => Promise<void>;
    let type: (editorIndex: number, text: string) => Promise<void>;
    let deleteLeft: (editorIndex: number) => Promise<void>;
    let textsShown: () => string[];

    Vitest.beforeEach(async () => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
        messagesToTheRuntime = [];
        messagesToThePage = [];
        session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

one two

<!-- cell: markdown id="c2" -->

six
`,
        );
        const executor = await React.act(async () => {
            const createdExecutor =
                new WebviewCommandExecutor.WebviewCommandExecutor(
                    root,
                    () => undefined,
                );
            RenderedDocument.connect(createdExecutor, (message) =>
                messagesToTheRuntime.push(message as string),
            );
            return createdExecutor;
        });
        const panel = {
            webview: {
                postMessage: (message: string) =>
                    messagesToThePage.push(message),
            },
        };
        session.subscribeToDocument(
            new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                panel as never,
            ),
        );
        session.subscribeToDiffs(
            new WebviewRenderStateSynchronizer.DocumentRenderStateSynchronizer(
                panel as never,
            ),
        );
        deliverToTheRuntime = () => {
            for (const message of messagesToTheRuntime.splice(0)) {
                const command =
                    CommandSerialization.deserializeCommand<ApplyDiff.ApplyDiffCommand>(
                        message,
                    );
                command.invoke(session);
            }
        };
        deliverToThePage = async () => {
            await React.act(async () => {
                for (const message of messagesToThePage.splice(0)) {
                    executor.executeMessageReceivedFromVscodeRuntime(
                        new MessageEvent("message", { data: message }),
                    );
                }
            });
        };
        type = async (editorIndex, text) => {
            await React.act(async () => {
                const editor = monaco.editor.getEditors()[editorIndex];
                const model = editor.getModel()!;
                editor.setPosition(model.getFullModelRange().getEndPosition());
                editor.trigger("keyboard", "type", { text });
            });
        };
        deleteLeft = async (editorIndex) => {
            await React.act(async () => {
                const editor = monaco.editor.getEditors()[editorIndex];
                editor.trigger("keyboard", "deleteLeft", null);
            });
        };
        textsShown = () =>
            monaco.editor.getEditors().map((editor) => editor.getValue());
        await deliverToThePage();
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it("changes the document of the session", async () => {
        await type(0, " three");
        deliverToTheRuntime();

        const [cell] = session.document.cells as MarkdownCell.MarkdownCell[];
        Vitest.expect(cell.markdownText).toBe("one two three");
    });

    Vitest.it(
        "shows the change at once, before the runtime answers",
        async () => {
            await type(0, " three");

            const wordCount = document.querySelector(".badge")!;
            Vitest.expect(wordCount.textContent).toBe("4 words");
        },
    );

    Vitest.it(
        "does not make the same change twice when the runtime answers",
        async () => {
            await type(0, " three");
            deliverToTheRuntime();
            await type(0, " four");
            await deliverToThePage();

            Vitest.expect(textsShown()).toEqual(["one two three four", "six"]);
        },
    );

    Vitest.it("shows a change the runtime makes", async () => {
        session.modifyDocument((story) => {
            const cell = story.cellWithId("c2") as MarkdownCell.MarkdownCell;
            cell.setMarkdownText("seven");
            return story;
        });
        await deliverToThePage();

        Vitest.expect(textsShown()).toEqual(["one two", "seven"]);
        Vitest.expect(messagesToTheRuntime).toEqual([]);
    });

    Vitest.it(
        "ends with the text of the runtime when both change a cell at the same time",
        async () => {
            await type(0, " three");
            session.modifyDocument((story) => {
                const cell = story.cellWithId(
                    "c1",
                ) as MarkdownCell.MarkdownCell;
                cell.setMarkdownText("Now one two");
                return story;
            });
            await deliverToThePage();
            deliverToTheRuntime();
            await deliverToThePage();

            const [cell] = session.document
                .cells as MarkdownCell.MarkdownCell[];
            Vitest.expect(textsShown()).toEqual([cell.markdownText, "six"]);
        },
    );

    Vitest.it(
        "keeps a space the author has just typed or uncovered",
        async () => {
            await type(0, " 3");
            await deleteLeft(0);
            deliverToTheRuntime();
            await deliverToThePage();
            Vitest.expect(textsShown()).toEqual(["one two ", "six"]);

            await type(0, "four");
            deliverToTheRuntime();
            const [cell] = session.document
                .cells as MarkdownCell.MarkdownCell[];
            Vitest.expect(cell.markdownText).toBe("one two four");
        },
    );
});
