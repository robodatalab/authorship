import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownViewer from "../../../../extension/webview_components/markdown/MarkdownViewer";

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

    Vitest.it("formatted text: a heading", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer id="tested-component">
                    {"# 111"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>111</h1>\n");
    });

    Vitest.it("formatted text: bold text", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer id="tested-component">
                    {"111 **222**"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<p>111 <strong>222</strong></p>\n");
    });

    Vitest.it("formatted text: a list", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer id="tested-component">
                    {"- 111\n- 222"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<ul>\n<li>111</li>\n<li>222</li>\n</ul>\n");
    });

    Vitest.it("formatted text: two spaces between words", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer id="tested-component">
                    {"111 222  333"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<p>111 222  333</p>\n");
    });

    Vitest.it("text selection callback: part of one word", async () => {
        const reportedSelections: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextSelected={(from, to) => {
                        reportedSelections.push({ from, to });
                    }}
                >
                    {"111 222 333"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const selectedRange = document.createRange();
        selectedRange.setStart(
            testedComponent.querySelector("p")!.childNodes[0],
            5,
        );
        selectedRange.setEnd(
            testedComponent.querySelector("p")!.childNodes[0],
            6,
        );

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(selectedRange);
            document.dispatchEvent(new Event("selectionchange"));
        });

        Vitest.expect(reportedSelections.at(-1)).toEqual({ from: 4, to: 7 });
    });

    Vitest.it(
        "text selection callback: the end of one word and the start of the next",
        async () => {
            const reportedSelections: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextSelected={(from, to) => {
                            reportedSelections.push({ from, to });
                        }}
                    >
                        {"111 222 333"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const selectedRange = document.createRange();
            selectedRange.setStart(
                testedComponent.querySelector("p")!.childNodes[0],
                1,
            );
            selectedRange.setEnd(
                testedComponent.querySelector("p")!.childNodes[0],
                5,
            );

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(selectedRange);
                document.dispatchEvent(new Event("selectionchange"));
            });

            Vitest.expect(reportedSelections.at(-1)).toEqual({
                from: 0,
                to: 7,
            });
        },
    );

    Vitest.it(
        "text selection callback: a bold word and the word after it",
        async () => {
            const reportedSelections: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextSelected={(from, to) => {
                            reportedSelections.push({ from, to });
                        }}
                    >
                        {"111 **222** 333"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const selectedRange = document.createRange();
            selectedRange.setStart(
                testedComponent.querySelector("strong")!.childNodes[0],
                1,
            );
            selectedRange.setEnd(
                testedComponent.querySelector("p")!.childNodes[2],
                2,
            );

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(selectedRange);
                document.dispatchEvent(new Event("selectionchange"));
            });

            Vitest.expect(reportedSelections.at(-1)).toEqual({
                from: 4,
                to: 15,
            });
        },
    );

    Vitest.it(
        "text selection callback: the first word of the second list item",
        async () => {
            const reportedSelections: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextSelected={(from, to) => {
                            reportedSelections.push({ from, to });
                        }}
                    >
                        {"1. 111 222\n2. 333 444"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const selectedRange = document.createRange();
            selectedRange.setStart(
                testedComponent.querySelector("li:nth-child(2)")!.childNodes[0],
                0,
            );
            selectedRange.setEnd(
                testedComponent.querySelector("li:nth-child(2)")!.childNodes[0],
                3,
            );

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(selectedRange);
                document.dispatchEvent(new Event("selectionchange"));
            });

            Vitest.expect(reportedSelections.at(-1)).toEqual({
                from: 14,
                to: 17,
            });
        },
    );

    Vitest.it("text selection callback: nothing", async () => {
        const reportedSelections: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextSelected={(from, to) => {
                        reportedSelections.push({ from, to });
                    }}
                >
                    {"111 222 333"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const selectedRange = document.createRange();
        selectedRange.setStart(
            testedComponent.querySelector("p")!.childNodes[0],
            5,
        );
        selectedRange.setEnd(
            testedComponent.querySelector("p")!.childNodes[0],
            5,
        );

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(selectedRange);
            document.dispatchEvent(new Event("selectionchange"));
        });

        Vitest.expect(reportedSelections.at(-1)).toEqual({ from: 0, to: 0 });
    });

    Vitest.it("text click callback: inside a word", async () => {
        const reportedClicks: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextClicked={(from, to) => {
                        reportedClicks.push({ from, to });
                    }}
                >
                    {"111 222 **333** 444"}
                </MarkdownViewer.MarkdownViewer>,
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

        Vitest.expect(reportedClicks).toEqual([{ from: 4, to: 7 }]);
    });

    Vitest.it(
        "text click callback: before the first letter of a word",
        async () => {
            const reportedClicks: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextClicked={(from, to) => {
                            reportedClicks.push({ from, to });
                        }}
                    >
                        {"111 222 **333** 444"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const caret = document.createRange();
            caret.setStart(
                testedComponent.querySelector("p")!.childNodes[2],
                1,
            );
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                testedComponent.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(reportedClicks).toEqual([{ from: 16, to: 19 }]);
        },
    );

    Vitest.it(
        "text click callback: after the last letter of a word",
        async () => {
            const reportedClicks: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextClicked={(from, to) => {
                            reportedClicks.push({ from, to });
                        }}
                    >
                        {"111 222 **333** 444"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const caret = document.createRange();
            caret.setStart(
                testedComponent.querySelector("p")!.childNodes[0],
                7,
            );
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                testedComponent.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(reportedClicks).toEqual([{ from: 4, to: 7 }]);
        },
    );

    Vitest.it("text click callback: inside a bold word", async () => {
        const reportedClicks: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextClicked={(from, to) => {
                        reportedClicks.push({ from, to });
                    }}
                >
                    {"111 222 **333** 444"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const caret = document.createRange();
        caret.setStart(
            testedComponent.querySelector("strong")!.childNodes[0],
            1,
        );
        caret.collapse(true);

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(caret);
            testedComponent.dispatchEvent(
                new MouseEvent("click", { bubbles: true }),
            );
        });

        Vitest.expect(reportedClicks).toEqual([{ from: 8, to: 15 }]);
    });

    Vitest.it("text click callback: at the end of the line", async () => {
        const reportedClicks: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextClicked={(from, to) => {
                        reportedClicks.push({ from, to });
                    }}
                >
                    {"111 222 **333** 444"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const caret = document.createRange();
        caret.setStart(testedComponent.querySelector("p")!.childNodes[2], 4);
        caret.collapse(true);

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(caret);
            testedComponent.dispatchEvent(
                new MouseEvent("click", { bubbles: true }),
            );
        });

        Vitest.expect(reportedClicks).toEqual([{ from: 16, to: 19 }]);
    });

    Vitest.it(
        "text click callback: between two spaces after a word",
        async () => {
            const reportedClicks: { from: number; to: number }[] = [];
            await React.act(async () => {
                root.render(
                    <MarkdownViewer.MarkdownViewer
                        id="tested-component"
                        onTextClicked={(from, to) => {
                            reportedClicks.push({ from, to });
                        }}
                    >
                        {"111 222  333"}
                    </MarkdownViewer.MarkdownViewer>,
                );
            });
            const testedComponent =
                document.getElementById("tested-component")!;
            const caret = document.createRange();
            caret.setStart(
                testedComponent.querySelector("p")!.childNodes[0],
                8,
            );
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                testedComponent.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(reportedClicks).toEqual([]);
        },
    );

    Vitest.it("text click callback: before the first word", async () => {
        const reportedClicks: { from: number; to: number }[] = [];
        await React.act(async () => {
            root.render(
                <MarkdownViewer.MarkdownViewer
                    id="tested-component"
                    onTextClicked={(from, to) => {
                        reportedClicks.push({ from, to });
                    }}
                >
                    {"111 222"}
                </MarkdownViewer.MarkdownViewer>,
            );
        });
        const testedComponent = document.getElementById("tested-component")!;
        const caret = document.createRange();
        caret.setStart(testedComponent.querySelector("p")!.childNodes[0], 0);
        caret.collapse(true);

        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(caret);
            testedComponent.dispatchEvent(
                new MouseEvent("click", { bubbles: true }),
            );
        });

        Vitest.expect(reportedClicks).toEqual([{ from: 0, to: 3 }]);
    });

    Vitest.it(
        "location of rendered text: the first and the last line of a word on screen",
        async () => {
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
                4,
                7,
            );

            Vitest.expect(locatedText).toEqual({
                startsAt: { x: 10, top: 100, bottom: 118 },
                endsAt: { x: 40, top: 118, bottom: 136 },
            });
        },
    );

    Vitest.it(
        "location of rendered text: nothing for the space between two words",
        async () => {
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
                3,
                4,
            );

            Vitest.expect(locatedText).toBeNull();
        },
    );

    Vitest.it(
        "location of rendered text: nothing for a span past the end of the markdown",
        async () => {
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
                20,
                30,
            );

            Vitest.expect(locatedText).toBeNull();
        },
    );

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
