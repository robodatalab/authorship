import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorManuscriptPane from "../../../../extension/webview/author_editor/author_file_editor_canvas/AuthorFileEditorManuscriptPane";

Vitest.describe("AuthorFileEditorManuscriptPane", () => {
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

    Vitest.it("cells hosted under the title of the pane", async () => {
        await React.act(async () => {
            root.render(
                <div id="tested-component">
                    <AuthorFileEditorManuscriptPane.AuthorFileEditorManuscriptPane>
                        <ul>
                            <li>1 2 3</li>
                        </ul>
                    </AuthorFileEditorManuscriptPane.AuthorFileEditorManuscriptPane>
                </div>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(
            '<section class="author-file-editor-pane author-file-editor-manuscript-pane" aria-label="Manuscript"><h2 class="author-file-editor-pane-title">Manuscript</h2><ul><li>1 2 3</li></ul></section>',
        );
    });
});
