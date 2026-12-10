import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as monaco from "monaco-editor/editor/editor.api";

import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as AuthorFileEditorMarkdownCell from "../../../extension/webview/cell_types/AuthorFileEditorMarkdownCell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";

Vitest.describe("AuthorFileEditorMarkdownCell", () => {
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

    Vitest.it("story text rendered as markdown", async () => {
        const cell = new MarkdownCell.MarkdownCell(
            "# Header 1\nThis is regular text",
            false,
            "tested-component",
        );

        await React.act(async () => {
            root.render(
                <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                    cell={cell}
                    sendMessagesToVscode={() => undefined}
                />,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("typed story text sent to the runtime", async () => {
        const cell = new MarkdownCell.MarkdownCell(
            "111 222 333",
            false,
            "tested-component",
        );
        const sentMessages: unknown[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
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
        const cell = new MarkdownCell.MarkdownCell(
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
            startCharacterOffsetInCell: 4,
            endCharacterOffsetInCell: 7,
            wordsInTheCell: "222",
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
                    <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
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

    Vitest.it("story text highlights drawn", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);
        const cell = new MarkdownCell.MarkdownCell(
            "111 222 333",
            false,
            "tested-component",
        );

        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    storyTextHighlights={[
                        {
                            startCharacterOffsetInCell: 0,
                            endCharacterOffsetInCell: 3,
                            highlightColor: 7,
                            emphasized: false,
                        },
                        {
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            highlightColor: 2,
                            emphasized: true,
                        },
                    ]}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                        cell={cell}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });

        const highlights = document.querySelectorAll(
            '[class^="markdown-editor-story-text-highlight"]',
        );
        const highlightsHtml = Array.from(
            highlights,
            (highlight) => highlight.outerHTML,
        );
        Vitest.expect(highlightsHtml).toEqual([
            '<div class="markdown-editor-story-text-highlight-1 markdown-editor-story-text-highlight" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            '<div class="markdown-editor-story-text-highlight-2 markdown-editor-story-text-highlight-emphasized" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        ]);
    });

    Vitest.it("prose errors marked", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);
        const cell = new MarkdownCell.MarkdownCell(
            "111 222 333",
            false,
            "tested-component",
        );

        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    proseErrors={[
                        {
                            cellId: "tested-component",
                            startCharacterOffsetInCell: 0,
                            endCharacterOffsetInCell: 3,
                            wordsInTheCell: "111",
                            isVisible: true,
                            ruleThatFoundTheError: "passive voice",
                            isAnErrorOf: "style",
                            reasonForError: "Passive voice",
                            correctVersion: "one",
                        },
                        {
                            cellId: "tested-component",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: true,
                            ruleThatFoundTheError: "agreement",
                            isAnErrorOf: "grammar",
                            reasonForError: "Subject and verb disagree",
                            correctVersion: "two",
                        },
                    ]}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                        cell={cell}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });

        const marks = document.querySelectorAll(".markdown-editor-mark");
        const marksHtml = Array.from(marks, (mark) => mark.outerHTML);
        Vitest.expect(marksHtml).toEqual([
            '<div class="markdown-editor-mark markdown-editor-mark-style" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            '<div class="markdown-editor-mark markdown-editor-mark-grammar" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        ]);
    });

    Vitest.it("selected story text reported", async () => {
        const cell = new MarkdownCell.MarkdownCell(
            "111 222 333",
            false,
            "tested-component",
        );
        const reportedSelections: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    onStoryTextSelected={(from, to) => {
                        reportedSelections.push({ from, to });
                    }}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                        cell={cell}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });
        const renderedText = document
            .getElementById("tested-component")!
            .querySelector("p")!.childNodes[0];
        const selectedRange = document.createRange();
        selectedRange.setStart(renderedText, 4);
        selectedRange.setEnd(renderedText, 7);

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(selectedRange);
            document.dispatchEvent(new Event("selectionchange"));
        });

        Vitest.expect(reportedSelections.at(-1)).toEqual({ from: 4, to: 7 });
    });

    Vitest.it("clicked story text reported", async () => {
        const cell = new MarkdownCell.MarkdownCell(
            "111 222 333",
            false,
            "tested-component",
        );
        const reportedClicks: number[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    onStoryTextClicked={(clickedAt) => {
                        reportedClicks.push(clickedAt);
                    }}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                        cell={cell}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const caret = document.createRange();
        caret.setStart(testedComponent.querySelector("p")!.childNodes[0], 5);
        caret.collapse(true);

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(caret);
            testedComponent.dispatchEvent(
                new MouseEvent("click", { bubbles: true }),
            );
        });

        Vitest.expect(reportedClicks).toEqual([4]);
    });
});
