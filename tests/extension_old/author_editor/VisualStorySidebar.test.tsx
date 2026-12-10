import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorSelectionFence from "../../../extension/webview/author_editor_old/AuthorFileEditorSelectionFence";
import * as VisualStorySidebar from "../../../extension/webview/author_editor_old/VisualStorySidebar";
import * as MultiEditorRenderTextLocator from "../../../extension/webview/markdown/MultiEditorRenderTextLocator";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as WebviewRenderState from "../../../extension/vscode_runtime/webview_render_state";

Vitest.describe("VisualStorySidebar", () => {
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

    Vitest.it("story with nothing selected drawn without marks", async () => {
        const storyText = new MarkdownCell.MarkdownCell("1 2 3", false, "m1");
        const emptyRenderState = new WebviewRenderState.WebviewRenderState();
        const renderState = emptyRenderState.with({ cells: [storyText] });
        const scrolledList = React.createRef<HTMLElement>();

        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
                        <div id="tested-component">
                            <VisualStorySidebar.VisualStorySidebar
                                renderState={renderState}
                                scrolledList={scrolledList}
                            />
                        </div>
                    </MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(
            '<div class="visual-story-sidebar" aria-hidden="true"><svg class="visual-story-sidebar-drawing"><rect class="visual-story-sidebar-area-in-view" x="0" y="0" width="100%" height="0"></rect></svg></div>',
        );
    });
});
