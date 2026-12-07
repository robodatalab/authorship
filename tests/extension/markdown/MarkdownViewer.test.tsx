import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownViewer from "../../../extension/webview/markdown/MarkdownViewer";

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
    ])("formatted text: $name", async ({ markdown, html }) => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer id="tested-component">
                    {markdown}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(html);
    });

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
        "text selection callback: $name",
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
                        id="tested-component"
                        onTextSelected={(from, to) => {
                            reportedSelections.push({ from, to });
                        }}
                    >
                        {markdown}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const selectedRange = document.createRange();
            selectedRange.setStart(
                testedComponent.querySelector(startElement)!.childNodes[
                    startChild
                ],
                startOffset,
            );
            selectedRange.setEnd(
                testedComponent.querySelector(endElement)!.childNodes[endChild],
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
            clickedWords: [{ from: 4, to: 7 }],
        },
        {
            name: "before the first letter of a word",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 2,
            clickedOffset: 1,
            clickedWords: [{ from: 16, to: 19 }],
        },
        {
            name: "after the last letter of a word",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 7,
            clickedWords: [{ from: 4, to: 7 }],
        },
        {
            name: "inside a bold word",
            markdown: "111 222 **333** 444",
            clickedElement: "strong",
            clickedChild: 0,
            clickedOffset: 1,
            clickedWords: [{ from: 8, to: 15 }],
        },
        {
            name: "at the end of the line",
            markdown: "111 222 **333** 444",
            clickedElement: "p",
            clickedChild: 2,
            clickedOffset: 4,
            clickedWords: [{ from: 16, to: 19 }],
        },
        {
            name: "between two spaces after a word",
            markdown: "111 222  333",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 8,
            clickedWords: [],
        },
        {
            name: "before the first word",
            markdown: "111 222",
            clickedElement: "p",
            clickedChild: 0,
            clickedOffset: 0,
            clickedWords: [{ from: 0, to: 3 }],
        },
    ])(
        "text click callback: $name",
        async ({
            markdown,
            clickedElement,
            clickedChild,
            clickedOffset,
            clickedWords,
        }) => {
            const reportedClicks: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextClicked={(from, to) => {
                            reportedClicks.push({ from, to });
                        }}
                    >
                        {markdown}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const caret = document.createRange();
            caret.setStart(
                testedComponent.querySelector(clickedElement)!.childNodes[
                    clickedChild
                ],
                clickedOffset,
            );
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                testedComponent.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(reportedClicks).toEqual(clickedWords);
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
    ])("location of rendered text: $name", async ({ from, to, location }) => {
        Vitest.vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 90, top: 100, bottom: 118 },
            { left: 5, right: 40, top: 118, bottom: 136 },
        ] as unknown as DOMRectList);
        const markdownViewer =
            React.createRef<
                React.ComponentRef<typeof MarkdownViewer.MarkdownViewer>
            >();
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer ref={markdownViewer}>
                    {"111 222 333"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        const locatedText = markdownViewer.current!.locationOfRenderedText(
            from,
            to,
        );

        Vitest.expect(locatedText).toEqual(location);
    });

    Vitest.it("double click callback", async () => {
        let doubleClickCount = 0;
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onDoubleClick={() => {
                        doubleClickCount += 1;
                    }}
                >
                    {"111 222 333"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        await React.act(async () => {
            document
                .getElementById("tested-component")!
                .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        });

        Vitest.expect(doubleClickCount).toBe(1);
    });

    Vitest.it(
        "keeps the text on the page when it is rendered again with the same markdown, so a selection in it is not lost",
        async () => {
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer id="tested-component">
                        {"111 222 333"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const textBeforeRerender = document
                .getElementById("tested-component")!
                .querySelector("p")!.firstChild!;

            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer id="tested-component">
                        {"111 222 333"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });

            Vitest.expect(textBeforeRerender.isConnected).toBe(true);
        },
    );
});
