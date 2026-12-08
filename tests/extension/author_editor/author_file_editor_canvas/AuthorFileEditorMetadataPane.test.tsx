import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MetadataPane from "../../../../extension/webview/author_editor/author_file_editor_canvas/MetadataPane";
import * as AuthorFileEditorSelectionFence from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import * as Storydoc from "authordoc/storydoc";

Vitest.describe("MetadataPane", () => {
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

    Vitest.it("cells hosted under the tabs of the pane", async () => {
        const story = Storydoc.Document.fromCells([]);

        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <div id="tested-component">
                        <MetadataPane.MetadataPane story={story}>
                            <ul>
                                <li>1 2 3</li>
                            </ul>
                        </MetadataPane.MetadataPane>
                    </div>
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(
            '<section class="author-file-editor-pane author-file-editor-metadata-pane" aria-label="Metadata"><div class="author-file-editor-pane-title author-file-editor-pane-tabs" role="tablist"><button type="button" role="tab" class="author-file-editor-pane-tab" aria-selected="true">Metadata</button><button type="button" role="tab" class="author-file-editor-pane-tab" aria-selected="false">Graph</button></div><ul><li>1 2 3</li></ul></section>',
        );
    });

    Vitest.it("cells put away when the graph tab is chosen", async () => {
        const story = Storydoc.Document.fromCells([]);
        await React.act(async () => {
            root.render(
                <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
                    <MetadataPane.MetadataPane story={story}>
                        <ul id="hosted-cells">
                            <li>1 2 3</li>
                        </ul>
                    </MetadataPane.MetadataPane>
                </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>,
            );
        });
        const tabs = document.querySelectorAll('[role="tab"]');

        await React.act(async () => {
            tabs[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });

        Vitest.expect(document.getElementById("hosted-cells")).toBe(null);
    });
});
