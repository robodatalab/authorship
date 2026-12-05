import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownViewer from "../../../extension/webview/markdown/MarkdownViewer";
import type * as MarkdownEditorMediator from "../../../extension/webview/markdown/MarkdownEditorMediator";

Vitest.describe("MarkdownViewer", () => {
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
        Vitest.vi.unstubAllGlobals();
        Vitest.vi.restoreAllMocks();
    });

    Vitest.it.each([
        {
            name: "a heading",
            markdown: "# 111",
            html: "<h1>111</h1>\n",
        },
        {
            name: "bold text",
            markdown: "111 **222**",
            html: "<p>111 <strong>222</strong></p>\n",
        },
        {
            name: "a list",
            markdown: "- 111\n- 222",
            html: "<ul>\n<li>111</li>\n<li>222</li>\n</ul>\n",
        },
        {
            name: "two spaces between words",
            markdown: "111 222  333",
            html: "<p>111 222  333</p>\n",
        },
    ])("shows $name as formatted text", async ({ markdown, html }) => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    markdown={markdown}
                    highlights={[]}
                    storyTextHighlights={[]}
                    onTextSelected={() => undefined}
                    onTextClicked={() => undefined}
                    onDoubleClick={() => undefined}
                />,
            );
        });

        Vitest.expect(
            document.querySelector(".markdown-rendered")!.innerHTML,
        ).toBe(html);
    });

    Vitest.it.each([
        {
            name: "a find match",
            isCurrent: false,
            html: '<p>111 <mark class="author-file-editor-find-match">222</mark> 333</p>\n',
        },
        {
            name: "the current find match",
            isCurrent: true,
            html: '<p>111 <mark class="author-file-editor-find-match author-file-editor-find-match-current">222</mark> 333</p>\n',
        },
    ])("marks $name", async ({ isCurrent, html }) => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    markdown="111 222 333"
                    highlights={[{ at: 4, end: 7, isCurrent }]}
                    storyTextHighlights={[]}
                    onTextSelected={() => undefined}
                    onTextClicked={() => undefined}
                    onDoubleClick={() => undefined}
                />,
            );
        });

        Vitest.expect(
            document.querySelector(".markdown-rendered")!.innerHTML,
        ).toBe(html);
    });

    Vitest.it.each([
        {
            name: "in its colour",
            highlightColor: 1,
            emphasized: false,
            highlightName: "markdown-editor-story-text-highlight-1",
        },
        {
            name: "in the emphasized shade of its colour",
            highlightColor: 1,
            emphasized: true,
            highlightName: "markdown-editor-story-text-highlight-emphasized-1",
        },
        {
            name: "in the first colours again after the sixth",
            highlightColor: 7,
            emphasized: false,
            highlightName: "markdown-editor-story-text-highlight-1",
        },
    ])(
        "highlights story text $name",
        async ({ highlightColor, emphasized, highlightName }) => {
            const cssHighlights = new Map<string, Set<Range>>();
            Vitest.vi.stubGlobal("Highlight", Set);
            Vitest.vi.stubGlobal("CSS", { highlights: cssHighlights });

            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        markdown="111 222 **333** 444"
                        highlights={[]}
                        storyTextHighlights={[
                            {
                                startCharacterOffsetInCell: 8,
                                endCharacterOffsetInCell: 19,
                                highlightColor,
                                emphasized,
                            },
                        ]}
                        onTextSelected={() => undefined}
                        onTextClicked={() => undefined}
                        onDoubleClick={() => undefined}
                    />,
                );
            });

            const highlightedRanges = cssHighlights.get(highlightName)!;
            const highlightedTexts = [...highlightedRanges].map((range) =>
                range.toString(),
            );
            Vitest.expect(highlightedTexts).toEqual(["333 444"]);
        },
    );

    Vitest.it.each([
        {
            name: "part of one word",
            markdown: "111 222 333",
            startElement: "p",
            startChild: 0,
            startOffset: 5,
            endElement: "p",
            endChild: 0,
            endOffset: 6,
            selection: { from: 4, to: 7 },
        },
        {
            name: "the end of one word and the start of the next",
            markdown: "111 222 333",
            startElement: "p",
            startChild: 0,
            startOffset: 1,
            endElement: "p",
            endChild: 0,
            endOffset: 5,
            selection: { from: 0, to: 7 },
        },
        {
            name: "a bold word and the word after it",
            markdown: "111 **222** 333",
            startElement: "strong",
            startChild: 0,
            startOffset: 1,
            endElement: "p",
            endChild: 2,
            endOffset: 2,
            selection: { from: 4, to: 15 },
        },
        {
            name: "the first word of the second list item",
            markdown: "1. 111 222\n2. 333 444",
            startElement: "li:nth-child(2)",
            startChild: 0,
            startOffset: 0,
            endElement: "li:nth-child(2)",
            endChild: 0,
            endOffset: 3,
            selection: { from: 14, to: 17 },
        },
        {
            name: "nothing",
            markdown: "111 222 333",
            startElement: "p",
            startChild: 0,
            startOffset: 5,
            endElement: "p",
            endChild: 0,
            endOffset: 5,
            selection: { from: 0, to: 0 },
        },
    ])(
        "reports the whole words of the markdown when the selection covers $name",
        async ({
            markdown,
            startElement,
            startChild,
            startOffset,
            endElement,
            endChild,
            endOffset,
            selection,
        }) => {
            const reportedSelections: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        markdown={markdown}
                        highlights={[]}
                        storyTextHighlights={[]}
                        onTextSelected={(from, to) => {
                            reportedSelections.push({ from, to });
                        }}
                        onTextClicked={() => undefined}
                        onDoubleClick={() => undefined}
                    />,
                );
            });
            const rendered = document.querySelector(".markdown-rendered")!;
            const selectedRange = document.createRange();
            selectedRange.setStart(
                rendered.querySelector(startElement)!.childNodes[startChild],
                startOffset,
            );
            selectedRange.setEnd(
                rendered.querySelector(endElement)!.childNodes[endChild],
                endOffset,
            );

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(selectedRange);
                document.dispatchEvent(new Event("selectionchange"));
            });

            Vitest.expect(reportedSelections.at(-1)).toEqual(selection);
        },
    );

    Vitest.it.each([
        {
            name: "inside a word",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 5,
            markdownOffset: 4,
        },
        {
            name: "before the first letter of a word",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 2,
            clickedOffset: 1,
            markdownOffset: 16,
        },
        {
            name: "after the last letter of a word",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 7,
            markdownOffset: 4,
        },
        {
            name: "inside a bold word",
            markdown: "111 222 **333** 444",
            clickedElement: "strong",
            clickedChild: 0,
            clickedOffset: 1,
            markdownOffset: 8,
        },
        {
            name: "at the end of the line",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 2,
            clickedOffset: 4,
            markdownOffset: 16,
        },
        {
            name: "between two spaces after a word",
            markdown: "111 222  333",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 8,
            markdownOffset: 8,
        },
        {
            name: "before the first word",
            markdown: "111 222",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 0,
            markdownOffset: 0,
        },
    ])(
        "reports where in the markdown the click was when it is $name",
        async ({
            markdown,
            clickedElement,
            clickedChild,
            clickedOffset,
            markdownOffset,
        }) => {
            const reportedClicks: number[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        markdown={markdown}
                        highlights={[]}
                        storyTextHighlights={[]}
                        onTextSelected={() => undefined}
                        onTextClicked={(clickedAt) => {
                            reportedClicks.push(clickedAt);
                        }}
                        onDoubleClick={() => undefined}
                    />,
                );
            });
            const rendered = document.querySelector(".markdown-rendered")!;
            const caret = document.createRange();
            caret.setStart(
                rendered.querySelector(clickedElement)!.childNodes[
                    clickedChild
                ],
                clickedOffset,
            );
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                rendered.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(reportedClicks).toEqual([markdownOffset]);
        },
    );

    Vitest.it.each([
        {
            name: "the first and the last line of a word on screen",
            from: 4,
            to: 7,
            location: {
                startsAt: { x: 10, top: 100, bottom: 118 },
                endsAt: { x: 40, top: 118, bottom: 136 },
            },
        },
        {
            name: "nothing for the space between two words",
            from: 3,
            to: 4,
            location: null,
        },
        {
            name: "nothing for a span past the end of the markdown",
            from: 20,
            to: 30,
            location: null,
        },
    ])("locates $name", async ({ from, to, location }) => {
        Vitest.vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 90, top: 100, bottom: 118 },
            { left: 5, right: 40, top: 118, bottom: 136 },
        ] as unknown as DOMRectList);
        const markdownViewer =
            React.createRef<MarkdownEditorMediator.ComponentWithTextLocation>();
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    ref={markdownViewer}
                    markdown="111 222 333"
                    highlights={[]}
                    storyTextHighlights={[]}
                    onTextSelected={() => undefined}
                    onTextClicked={() => undefined}
                    onDoubleClick={() => undefined}
                />,
            );
        });

        const locatedText = markdownViewer.current!.locationOfRenderedText(
            from,
            to,
        );

        Vitest.expect(locatedText).toEqual(location);
    });

    Vitest.it("reports a double click on the text", async () => {
        let doubleClickCount = 0;
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    markdown="111 222 333"
                    highlights={[]}
                    storyTextHighlights={[]}
                    onTextSelected={() => undefined}
                    onTextClicked={() => undefined}
                    onDoubleClick={() => {
                        doubleClickCount += 1;
                    }}
                />,
            );
        });
        const rendered = document.querySelector(".markdown-rendered")!;

        await React.act(async () => {
            rendered.dispatchEvent(
                new MouseEvent("dblclick", { bubbles: true }),
            );
        });

        Vitest.expect(doubleClickCount).toBe(1);
    });

    Vitest.it(
        "keeps the text on the page when it is rendered again with the same markdown, so a selection in it is not lost",
        async () => {
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        markdown="111 222 333"
                        highlights={[]}
                        storyTextHighlights={[]}
                        onTextSelected={() => undefined}
                        onTextClicked={() => undefined}
                        onDoubleClick={() => undefined}
                    />,
                );
            });
            const textBeforeRerender = document.querySelector(
                ".markdown-rendered p",
            )!.firstChild!;

            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        markdown="111 222 333"
                        highlights={[]}
                        storyTextHighlights={[]}
                        onTextSelected={() => undefined}
                        onTextClicked={() => undefined}
                        onDoubleClick={() => undefined}
                    />,
                );
            });

            Vitest.expect(textBeforeRerender.isConnected).toBe(true);
        },
    );
});
