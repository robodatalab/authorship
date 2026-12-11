import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Highlight from "../../../extension/webview/components/Highlight";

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

    Vitest.it("draws a rectangle over the referenced text", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <>
                    <div data-owner="cellid-c1">
                        <div data-owner="markdown">111 222 333</div>
                    </div>
                    <Highlight.Highlight
                        id="tested-component"
                        highlight={{
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: true,
                            payload: null,
                        }}
                    />
                </>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe(
            '<div class="highlight-rectangle" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        );
    });

    Vitest.it(
        "draws a rectangle for every line the text runs over",
        async () => {
            vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
                { left: 10, right: 90, top: 100, bottom: 118 },
                { left: 5, right: 40, top: 118, bottom: 136 },
            ] as unknown as DOMRectList);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">111 222 333</div>
                        </div>
                        <Highlight.Highlight
                            id="tested-component"
                            highlight={{
                                cellId: "c1",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 7,
                                wordsInTheCell: "222",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(
                document.getElementById("tested-component")!.innerHTML,
            ).toBe(
                '<div class="highlight-rectangle" style="left: 10px; top: 100px; width: 80px; height: 18px;"></div>' +
                    '<div class="highlight-rectangle" style="left: 5px; top: 118px; width: 35px; height: 18px;"></div>',
            );
        },
    );

    Vitest.it(
        "measures the referenced text in the markdown of its cell",
        async () => {
            const getClientRects = vi
                .spyOn(Range.prototype, "getClientRects")
                .mockReturnValue([] as unknown as DOMRectList);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div>The header</div>
                            <div data-owner="markdown">111 222 333</div>
                        </div>
                        <div data-owner="cellid-c2">
                            <div data-owner="markdown">444 555 666</div>
                        </div>
                        <Highlight.Highlight
                            highlight={{
                                cellId: "c2",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 7,
                                wordsInTheCell: "555",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(getClientRects.mock.contexts.at(-1)!.toString()).toBe(
                "555",
            );
        },
    );

    Vitest.it(
        "measures referenced text that runs across several elements",
        async () => {
            const getClientRects = vi
                .spyOn(Range.prototype, "getClientRects")
                .mockReturnValue([] as unknown as DOMRectList);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">
                                <p>
                                    111 <em>222</em> 333
                                </p>
                            </div>
                        </div>
                        <Highlight.Highlight
                            highlight={{
                                cellId: "c1",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 11,
                                wordsInTheCell: "222 333",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(getClientRects.mock.contexts.at(-1)!.toString()).toBe(
                "222 333",
            );
        },
    );

    Vitest.it(
        "draws over the text in every place its cell is shown",
        async () => {
            vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
                { left: 10, right: 40, top: 100, bottom: 118 },
            ] as unknown as DOMRectList);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">111 222 333</div>
                        </div>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">111 222 333</div>
                        </div>
                        <Highlight.Highlight
                            id="tested-component"
                            highlight={{
                                cellId: "c1",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 7,
                                wordsInTheCell: "222",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(
                document.getElementById("tested-component")!.innerHTML,
            ).toBe(
                '<div class="highlight-rectangle" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>' +
                    '<div class="highlight-rectangle" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            );
        },
    );

    Vitest.it("draws nothing when its cell is not on the page", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <>
                    <div data-owner="cellid-c1">
                        <div data-owner="markdown">111 222 333</div>
                    </div>
                    <Highlight.Highlight
                        id="tested-component"
                        highlight={{
                            cellId: "c2",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: true,
                            payload: null,
                        }}
                    />
                </>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("");
    });

    Vitest.it("draws nothing past the end of the text", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <>
                    <div data-owner="cellid-c1">
                        <div data-owner="markdown">111 222 333</div>
                    </div>
                    <Highlight.Highlight
                        id="tested-component"
                        highlight={{
                            cellId: "c1",
                            startCharacterOffsetInCell: 20,
                            endCharacterOffsetInCell: 30,
                            wordsInTheCell: "444",
                            isVisible: true,
                            payload: null,
                        }}
                    />
                </>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("");
    });

    Vitest.it("draws nothing for a highlight that is not visible", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);

        await React.act(async () => {
            root.render(
                <>
                    <div data-owner="cellid-c1">
                        <div data-owner="markdown">111 222 333</div>
                    </div>
                    <Highlight.Highlight
                        id="tested-component"
                        highlight={{
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: false,
                            payload: null,
                        }}
                    />
                </>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("");
    });

    // CHANGE 4: Highlight asks the text locator a component puts on the page
    Vitest.it(
        "draws where the text locator in its cell's markdown says the text is",
        async () => {
            const rectanglesOfTheText = vi
                .fn()
                .mockReturnValue([
                    { left: 10, right: 40, top: 100, bottom: 118 },
                ]);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">
                                <div
                                    data-text-locator="rectanglesOfTheText"
                                    ref={(element) => {
                                        Object.assign(element ?? {}, {
                                            rectanglesOfTheText,
                                        });
                                    }}
                                >
                                    111 *222* 333
                                </div>
                            </div>
                        </div>
                        <Highlight.Highlight
                            id="tested-component"
                            highlight={{
                                cellId: "c1",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 9,
                                wordsInTheCell: "*222*",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(
                document.getElementById("tested-component")!.innerHTML,
            ).toBe(
                '<div class="highlight-rectangle" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            );
        },
    );

    // CHANGE 4: Highlight asks the text locator a component puts on the page
    Vitest.it(
        "asks the text locator for the characters it highlights",
        async () => {
            const rectanglesOfTheText = vi.fn().mockReturnValue([]);

            await React.act(async () => {
                root.render(
                    <>
                        <div data-owner="cellid-c1">
                            <div data-owner="markdown">
                                <div
                                    data-text-locator="rectanglesOfTheText"
                                    ref={(element) => {
                                        Object.assign(element ?? {}, {
                                            rectanglesOfTheText,
                                        });
                                    }}
                                >
                                    111 *222* 333
                                </div>
                            </div>
                        </div>
                        <Highlight.Highlight
                            highlight={{
                                cellId: "c1",
                                startCharacterOffsetInCell: 4,
                                endCharacterOffsetInCell: 9,
                                wordsInTheCell: "*222*",
                                isVisible: true,
                                payload: null,
                            }}
                        />
                    </>,
                );
            });

            Vitest.expect(rectanglesOfTheText).toHaveBeenLastCalledWith(4, 9);
        },
    );
});
