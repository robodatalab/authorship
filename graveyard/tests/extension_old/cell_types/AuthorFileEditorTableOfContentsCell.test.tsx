import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as monaco from "monaco-editor/editor/editor.api";

import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as AuthorFileEditorTableOfContentsCell from "../../../extension/webview/cell_types/AuthorFileEditorTableOfContentsCell";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";

Vitest.describe("AuthorFileEditorTableOfContentsCell", () => {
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
        vi.restoreAllMocks();
    });

    Vitest.it("table of contents rendered as markdown", async () => {
        const cell = new TableOfContentsCell.TableOfContentsCell(
            "# Header 1\nThis is regular text",
            false,
            "tested-component",
        );

        await React.act(async () => {
            root.render(
                <AuthorFileEditorTableOfContentsCell.AuthorFileEditorTableOfContentsCell
                    cell={cell}
                    sendMessagesToVscode={() => undefined}
                />,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("typed table of contents sent to the runtime", async () => {
        const cell = new TableOfContentsCell.TableOfContentsCell(
            "111 222 333",
            false,
            "tested-component",
        );
        const sentMessages: unknown[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorTableOfContentsCell.AuthorFileEditorTableOfContentsCell
                    cell={cell}
                    sendMessagesToVscode={(message) => {
                        sentMessages.push(message);
                    }}
                />,
            );
        });
        await React.act(async () => {
            document
                .getElementById("tested-component")!
                .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        });
        const openEditors = monaco.editor.getEditors();

        await React.act(async () => {
            openEditors[0].trigger("keyboard", "type", { text: "!" });
        });

        Vitest.expect(sentMessages).toEqual([
            {
                type: "typed",
                cellId: "tested-component",
                markdown: "!111 222 333",
            },
        ]);
    });

    Vitest.it("find matches highlighted", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);
        const cell = new TableOfContentsCell.TableOfContentsCell(
            "111 222 333",
            false,
            "tested-component",
        );
        const findMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 0,
            endCharacterOffsetInCell: 3,
            wordsInTheCell: "111",
            isVisible: true,
        };
        const currentFindMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 8,
            endCharacterOffsetInCell: 11,
            wordsInTheCell: "333",
            isVisible: true,
        };

        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    findMatches={[findMatch, currentFindMatch]}
                    currentFindMatch={currentFindMatch}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorTableOfContentsCell.AuthorFileEditorTableOfContentsCell
                        cell={cell}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });

        const highlights = document.querySelectorAll(
            ".author-file-editor-find-match",
        );
        const highlightsHtml = Array.from(
            highlights,
            (highlight) => highlight.outerHTML,
        );
        Vitest.expect(highlightsHtml).toEqual([
            '<div class="author-file-editor-find-match" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            '<div class="author-file-editor-find-match author-file-editor-find-match-current" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        ]);
    });
});
