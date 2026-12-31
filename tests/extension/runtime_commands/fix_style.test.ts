import * as ReactDomClient from "react-dom/client";
import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as InProcessChannel from "../../../extension/messaging/channels/in_process_channel";
import * as FunctionCalls from "../../../extension/messaging/function_calls";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as FixStyle from "../../../extension/vscode_runtime/runtime_commands/fix_style";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as RenderedDocument from "../../../extension/webview/controllers/document/rendered_document";
import * as StyleController from "../../../extension/webview/controllers/style_controller";
import * as WebviewCommandExecutor from "../../../extension/webview/webview_command_executor";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Vscode from "../vscode";

const WAIT_FOR_THE_JOB = { timeout: 3000 };

vi.hoisted(() => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Chrome/142.0.0.0");
});

Vitest.describe("FixStyleCommand — the pass over the whole manuscript", () => {
    let root: ReactDomClient.Root;
    let disposables: FunctionCalls.Disposable[];
    let pressFixStyleOnThePageOf: (
        session: AuthorFileSession.AuthorFileSession,
    ) => Promise<void>;

    Vitest.beforeEach(() => {
        Vscode.shownMessages.length = 0;
        pressFixStyleOnThePageOf = async (session) => {
            const channel = new InProcessChannel.InProcessChannel();
            const documentUri = session.uri.toString();
            disposables = [
                FunctionCalls.bindOutboundChannel(channel),
                FunctionCalls.bindInboundChannel(channel, { FixStyle }),
                FunctionCalls.addRef(session, documentUri),
            ];
            const container = document.createElement("div");
            document.body.replaceChildren(container);
            document.body.dataset.documentUri = documentUri;
            root = ReactDomClient.createRoot(container);
            const executor = new WebviewCommandExecutor.WebviewCommandExecutor(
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
            const button = await vi.waitFor(() => {
                const buttons = [...document.querySelectorAll("button")];
                const fixStyle = buttons.find(
                    ({ textContent }) => textContent === "Fix style",
                );
                Vitest.expect(fixStyle).toBeDefined();
                return fixStyle!;
            });
            const finish = vi.spyOn(
                StyleController.StyleFix.prototype,
                "finish",
            );
            button.click();
            await vi.waitFor(() => {
                Vitest.expect(finish).toHaveReturned();
            }, WAIT_FOR_THE_JOB);
            finish.mockRestore();
        };
    });
    Vitest.afterEach(() => {
        root.unmount();
        for (const disposable of disposables) {
            disposable.dispose();
        }
        vi.unstubAllGlobals();
    });

    Vitest.it("sends the document to the server", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: null,
                    leftAlone: [],
                    sections: [],
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        await pressFixStyleOnThePageOf(session);

        Vitest.expect(fetch).toHaveBeenNthCalledWith(
            1,
            "http://127.0.0.1:8765/fix/style",
            Vitest.expect.objectContaining({
                body: JSON.stringify({
                    path: "/stories/story.author",
                    text: `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                }),
            }),
        );
    });

    Vitest.it(
        "puts each corrected section in the cell it came from",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        leftAlone: [],
                        sections: [
                            { cellId: "c1", source: "She opened the door." },
                            { cellId: "c2", source: "The bell rang." },
                        ],
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );

            await pressFixStyleOnThePageOf(session);

            Vitest.expect(session.document.cellWithId("c1")).toEqual(
                new MarkdownCell.MarkdownCell(
                    "She opened the door.",
                    false,
                    "c1",
                ),
            );
            Vitest.expect(session.document.cellWithId("c2")).toEqual(
                new MarkdownCell.MarkdownCell("The bell rang.", false, "c2"),
            );
        },
    );

    Vitest.it(
        "names the sections it left as the author wrote them",
        async () => {
            const fetch = vi
                .fn()
                .mockResolvedValueOnce(Response.json({ id: "job-1" }))
                .mockResolvedValueOnce(
                    Response.json({
                        running: false,
                        error: null,
                        leftAlone: [
                            {
                                opening: "She saw the door.",
                                why: "it came back mid-sentence",
                            },
                        ],
                        sections: [{ cellId: "c2", source: "The bell rang." }],
                    }),
                );
            vi.stubGlobal("fetch", fetch);
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
            );

            await pressFixStyleOnThePageOf(session);

            Vitest.expect(session.document.cellWithId("c1")).toEqual(
                new MarkdownCell.MarkdownCell("She saw the door.", false, "c1"),
            );
            Vitest.expect(Vscode.shownMessages).toEqual([
                "One section was left as you wrote it: “She saw the door.…” — it came back mid-sentence",
            ]);
        },
    );

    Vitest.it("says why the pass stopped", async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ id: "job-1" }))
            .mockResolvedValueOnce(
                Response.json({
                    running: false,
                    error: "the model is not serving",
                    leftAlone: [],
                    sections: [],
                }),
            );
        vi.stubGlobal("fetch", fetch);
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter id="ch1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter id="ch2" title="Two" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
        );

        await pressFixStyleOnThePageOf(session);

        Vitest.expect(Vscode.shownMessages).toEqual([
            "Cannot fix the style — the model is not serving",
        ]);
    });
});
