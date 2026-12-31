import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";

import * as InProcessChannel from "../../../extension/messaging/channels/in_process_channel";
import * as FunctionCalls from "../../../extension/messaging/function_calls";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as RenderedDocument from "../../../extension/webview/controllers/document/rendered_document";
import * as WebviewCommandExecutor from "../../../extension/webview/webview_command_executor";

vi.hoisted(() => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Chrome/142.0.0.0");
});

Vitest.describe(
    "ImportMarkdownCommand — imports markdown into the document",
    () => {
        let root: ReactDomClient.Root;
        let session: AuthorFileSession.AuthorFileSession;
        let disposables: FunctionCalls.Disposable[];
        let press: (label: string) => Promise<void>;
        let chooseInFilePicker: (manuscript: File) => void;

        Vitest.beforeEach(async () => {
            (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT =
                true;
            session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );
            const channel = new InProcessChannel.InProcessChannel();
            const documentUri = session.uri.toString();
            disposables = [
                FunctionCalls.bindOutboundChannel(channel),
                FunctionCalls.bindInboundChannel(channel, {}),
                FunctionCalls.addRef(session, documentUri),
            ];
            const container = document.createElement("div");
            document.body.replaceChildren(container);
            document.body.dataset.documentUri = documentUri;
            root = ReactDomClient.createRoot(container);
            await React.act(async () => {
                const executor =
                    new WebviewCommandExecutor.WebviewCommandExecutor(
                        root,
                        () => undefined,
                    );
                RenderedDocument.connect(executor, () => undefined);
                const postMessage = (data: string) =>
                    executor.executeMessageReceivedFromVscodeRuntime(
                        new MessageEvent("message", { data }),
                    );
                session.subscribeToDocument(
                    new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                        { webview: { postMessage } } as never,
                    ),
                );
            });
            press = async (label) => {
                await React.act(async () => {
                    const buttons = [...document.querySelectorAll("button")];
                    buttons
                        .find((button) => button.textContent === label)!
                        .click();
                });
            };
            chooseInFilePicker = (manuscript) => {
                Vitest.vi
                    .spyOn(HTMLInputElement.prototype, "click")
                    .mockImplementation(function (this: HTMLInputElement) {
                        Vitest.vi
                            .spyOn(this, "files", "get")
                            .mockReturnValue([manuscript] as never);
                        this.dispatchEvent(new Event("change"));
                    });
            };
        });

        Vitest.afterEach(async () => {
            await React.act(async () => root.unmount());
            for (const disposable of disposables) {
                disposable.dispose();
            }
            Vitest.vi.restoreAllMocks();
        });

        Vitest.it(
            "writes the chosen manuscript over the document, as cells",
            async () => {
                const manuscript = new File(
                    ["# Veriona\n\n### One\n\nShe saw the door.\n"],
                    "manuscript.md",
                );
                chooseInFilePicker(manuscript);

                await press("Import Markdown");
                await press("Replace");

                const writtenStory = session.document;
                const [titlePage, chapter, prose] = writtenStory.cells as [
                    TitlePageCell.TitlePageCell,
                    ChapterCell.ChapterCell,
                    MarkdownCell.MarkdownCell,
                ];
                Vitest.expect([
                    writtenStory.cells.length,
                    titlePage,
                    titlePage.title,
                    chapter,
                    chapter.title,
                    prose,
                    prose.markdownText,
                ]).toEqual([
                    3,
                    Vitest.expect.any(TitlePageCell.TitlePageCell),
                    "Veriona",
                    Vitest.expect.any(ChapterCell.ChapterCell),
                    "One",
                    Vitest.expect.any(MarkdownCell.MarkdownCell),
                    "She saw the door.",
                ]);
            },
        );

        Vitest.it(
            "leaves the document alone when the author does not confirm",
            async () => {
                const manuscript = new File(["# Veriona\n"], "manuscript.md");
                chooseInFilePicker(manuscript);
                const storyBefore = session.document.serialize();

                await press("Import Markdown");
                await press("Cancel");

                Vitest.expect(session.document.serialize()).toBe(storyBefore);
            },
        );
    },
);
