import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Highlight from "../../../extension/webview/components/Highlight";
import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";

Vitest.describe("Highlight", () => {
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

    Vitest.it.each([
        {
            name: "text on one line",
            from: 4,
            to: 7,
            html: '<div class="tested-highlight" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        },
        {
            name: "text that is not in its parent",
            from: 20,
            to: 30,
            html: "",
        },
    ])("positions itself over $name", async ({ from, to, html }) => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={true}
                    markdown="111 222 333"
                >
                    <Highlight.Highlight
                        id="tested-component"
                        from={from}
                        to={to}
                        className="tested-highlight"
                    />
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(html);
    });

    Vitest.it("cannot be rendered outside a MarkdownEditor", async () => {
        const renderOutsideAMarkdownEditor = async () => {
            await React.act(async () => {
                root.render(
                    <Highlight.Highlight
                        id="tested-component"
                        from={4}
                        to={7}
                        className="tested-highlight"
                    />,
                );
            });
        };

        await Vitest.expect(renderOutsideAMarkdownEditor).rejects.toThrow(
            "useAccessRenderedMarkdown can be used only in a child of MarkdownEditor",
        );
    });

    Vitest.it("positions itself over text on two lines", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 90, top: 100, bottom: 118 },
            { left: 5, right: 40, top: 118, bottom: 136 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={true}
                    markdown="111 222 333"
                >
                    <Highlight.Highlight
                        id="tested-component"
                        from={4}
                        to={7}
                        className="tested-highlight"
                    />
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(
            '<div class="tested-highlight" style="left: 10px; top: 100px; width: 80px; height: 18px;"></div>' +
                '<div class="tested-highlight" style="left: 5px; top: 118px; width: 35px; height: 18px;"></div>',
        );
    });
});
