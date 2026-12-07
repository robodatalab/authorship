import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MonacoEditorDouble from "./monaco_editor_double";
import * as CellMarkdownEditor from "../../../extension/webview/markdown/CellMarkdownEditor";
import * as CellTextLocator from "../../../extension/webview/markdown/CellTextLocator";
import * as SingleActiveCellEditor from "../../../extension/webview/markdown/SingleActiveCellEditor";

vi.mock(
    "monaco-editor/editor/contrib/multicursor/browser/multicursor.js",
    () => ({}),
);
vi.mock("monaco-editor/languages/definitions/markdown/markdown.js", () => ({
    conf: {},
    language: {},
}));
vi.mock("monaco-editor/editor/editor.api", async () =>
    MonacoEditorDouble.monacoEditorApi(),
);

Vitest.describe("SingleActiveCellEditor", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        MonacoEditorDouble.monacoEditorsOnThePage.length = 0;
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
                    <SingleActiveCellEditor.SingleActiveCellEditor>
                        <CellTextLocator.CellTextLocator>
                            <CellMarkdownEditor.CellMarkdownEditor id="first-editor">
                                {"# Header 1"}
                            </CellMarkdownEditor.CellMarkdownEditor>
                            <CellMarkdownEditor.CellMarkdownEditor id="second-editor">
                                {"# Header 2"}
                            </CellMarkdownEditor.CellMarkdownEditor>
                        </CellTextLocator.CellTextLocator>
                    </SingleActiveCellEditor.SingleActiveCellEditor>,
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
                        <SingleActiveCellEditor.SingleActiveCellEditor>
                            <CellTextLocator.CellTextLocator>
                                <CellMarkdownEditor.CellMarkdownEditor id="first-editor">
                                    {"# Header 1"}
                                </CellMarkdownEditor.CellMarkdownEditor>
                                <CellMarkdownEditor.CellMarkdownEditor id="second-editor">
                                    {"# Header 2"}
                                </CellMarkdownEditor.CellMarkdownEditor>
                            </CellTextLocator.CellTextLocator>
                        </SingleActiveCellEditor.SingleActiveCellEditor>,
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
