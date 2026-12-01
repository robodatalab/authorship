import * as Vitest from "vitest";

import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as Vscode from "../vscode";

Vitest.describe("WebviewRenderStateSynchronizer", () => {
    Vitest.it(
        "sends the webview the changed cell of a document without suggestions",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                    Vscode.Uri.file("/stories/the_door.author") as never,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
            let messagesSent: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        messagesSent.push(message);
                    },
                },
            };
            const webviewRenderStateSynchronizer =
                new WebviewRenderStateSynchronizer.WebviewRenderStateSynchronizer(
                    panel as never,
                );
            session.subscribeToDocument(webviewRenderStateSynchronizer);
            messagesSent = [];
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c2",
                    "He heard the bell.",
                    "He heard the bell twice.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(messagesSent).toEqual([
                {
                    type: "updateCells",
                    cells: [
                        `<!-- cell: markdown id="c2" -->

He heard the bell twice.
`,
                    ],
                    cellsThePageTyped: [],
                },
            ]);
        },
    );

    Vitest.it(
        "sends the webview the changed cell, as suggested, and the changed suggestion of a document with suggestions",
        () => {
            const session =
                AuthorFileEditorSession.AuthorFileEditorSession.fromText(
                    Vscode.Uri.file("/stories/the_door.author") as never,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
            let messagesSent: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        messagesSent.push(message);
                    },
                },
            };
            const webviewRenderStateSynchronizer =
                new WebviewRenderStateSynchronizer.WebviewRenderStateSynchronizer(
                    panel as never,
                );
            session.subscribeToDocument(webviewRenderStateSynchronizer);
            messagesSent = [];
            const diff = new Diff.AuthorDocDiff([
                CellTextChanged.CellTextChanged.between(
                    "c1",
                    "She saw the door at last.",
                    "She saw the door at last, slowly.",
                ),
            ]);

            session.applyDiffFromWebview(diff);

            Vitest.expect(messagesSent).toEqual([
                {
                    type: "updateCells",
                    cells: [
                        `<!-- cell: markdown id="c1" -->

She saw the door at last, slowly.
`,
                    ],
                    cellsThePageTyped: [],
                },
                {
                    type: "setSuggestions",
                    suggestions: `<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last, slowly" -->
`,
                },
            ]);
        },
    );
});
