import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";
import * as SingleActiveMarkdownEditorController from "../../../extension/webview/controllers/SingleActiveMarkdownEditorController";

Vitest.describe("SingleActiveMarkdownEditorController", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.describe("only one editor instance can be active at a time", () => {
        Vitest.it("the double clicked editor becomes active", async () => {
            await React.act(async () => {
                root.render(
                    <SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
                        <MarkdownEditor.MarkdownEditor
                            id="first-editor"
                            disabled={true}
                            markdown="# Header 1"
                        />
                        <MarkdownEditor.MarkdownEditor
                            id="second-editor"
                            disabled={true}
                            markdown="# Header 2"
                        />
                    </SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>,
                );
            });

            await React.act(async () => {
                document
                    .getElementById("second-editor")!
                    .dispatchEvent(
                        new MouseEvent("dblclick", { bubbles: true }),
                    );
            });

            Vitest.expect(
                document.getElementById("first-editor")!.innerHTML,
            ).toBe("<h1>Header 1</h1>\n");
            Vitest.expect(
                document.getElementById("second-editor")!.textContent,
            ).toBe("# Header 2");
        });

        Vitest.it(
            "the active editor stops being active when another is double clicked",
            async () => {
                await React.act(async () => {
                    root.render(
                        <SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
                            <MarkdownEditor.MarkdownEditor
                                id="first-editor"
                                disabled={true}
                                markdown="# Header 1"
                            />
                            <MarkdownEditor.MarkdownEditor
                                id="second-editor"
                                disabled={true}
                                markdown="# Header 2"
                            />
                        </SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>,
                    );
                });
                await React.act(async () => {
                    document
                        .getElementById("first-editor")!
                        .dispatchEvent(
                            new MouseEvent("dblclick", { bubbles: true }),
                        );
                });

                await React.act(async () => {
                    document
                        .getElementById("second-editor")!
                        .dispatchEvent(
                            new MouseEvent("dblclick", { bubbles: true }),
                        );
                });

                Vitest.expect(
                    document.getElementById("first-editor")!.innerHTML,
                ).toBe("<h1>Header 1</h1>\n");
                Vitest.expect(
                    document.getElementById("second-editor")!.textContent,
                ).toBe("# Header 2");
            },
        );
    });
});
