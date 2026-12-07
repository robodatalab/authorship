import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MonacoEditorDouble from "./monaco_editor_double";
import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";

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

Vitest.describe("MarkdownEditor", () => {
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
        vi.unstubAllGlobals();
    });

    Vitest.it("read-only renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    id="tested-component"
                    disabled={true}
                >
                    {"# Header 1\nThis is regular text"}
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.querySelector((id = "tested-component"))!.textContent,
        ).toBe("<b>Header 1</b><br>This is regular text</br>");
    });

    Vitest.it("editable renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    id="tested-component"
                    disabled={false}
                >
                    {"# Header 1\nThis is regular text"}
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.querySelector((id = "tested-component"))!.textContent,
        ).toBe("# Header 1\nThis is regular text");
    });
});
