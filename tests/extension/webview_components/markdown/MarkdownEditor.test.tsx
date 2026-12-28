import * as Vitest from "vitest";
import * as monaco from "monaco-editor/editor/editor.api";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownEditor from "../../../../extension/webview_components/markdown/MarkdownEditor";

Vitest.describe("MarkdownEditor", () => {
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

    Vitest.it("read-only renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    id="tested-component"
                    disabled={true}
                    markdown={"# Header 1\nThis is regular text"}
                />,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("editable renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    id="tested-component"
                    disabled={false}
                    markdown={"# Header 1\nThis is regular text"}
                />,
            );
        });

        const openEditors = monaco.editor.getEditors();
        const textsBeingEdited = openEditors.map((editor) => editor.getValue());
        Vitest.expect(textsBeingEdited).toEqual([
            "# Header 1\nThis is regular text",
        ]);
    });

    Vitest.it("read-only renderer after quitting edit mode", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    id="tested-component"
                    disabled={false}
                    markdown={"# Header 1\nThis is regular text"}
                />,
            );
        });

        await React.act(async () => {
            window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "Escape" }),
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("children of the read-only renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={true}
                    markdown="# Header 1"
                >
                    <div id="tested-component">child component</div>
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.textContent,
        ).toBe("child component");
    });

    Vitest.it("children of the editable renderer", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={false}
                    markdown="# Header 1"
                >
                    <div id="tested-component">child component</div>
                </MarkdownEditor.MarkdownEditor>,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.textContent,
        ).toBe("child component");
    });

    Vitest.describe("only one editor instance can be active at a time", () => {
        Vitest.it("the double clicked editor becomes active", async () => {
            await React.act(async () => {
                root.render(
                    <>
                        <MarkdownEditor.MarkdownEditor
                            id="first-editor"
                            disabled={true}
                            markdown="# Header 1"
                        />
                        <MarkdownEditor.MarkdownEditor
                            id="second-editor"
                            disabled={true}
                            markdown="# Header 2"
                        />
                    </>,
                );
            });

            await React.act(async () => {
                document
                    .getElementById("second-editor")!
                    .dispatchEvent(
                        new MouseEvent("dblclick", { bubbles: true }),
                    );
            });

            Vitest.expect(
                document.getElementById("first-editor")!.innerHTML,
            ).toBe("<h1>Header 1</h1>\n");
            const openEditors = monaco.editor.getEditors();
            const textsBeingEdited = openEditors.map((editor) =>
                editor.getValue(),
            );
            Vitest.expect(textsBeingEdited).toEqual(["# Header 2"]);
        });

        Vitest.it(
            "the active editor stops being active when another is double clicked",
            async () => {
                Vitest.vi.useFakeTimers();
                await React.act(async () => {
                    root.render(
                        <>
                            <MarkdownEditor.MarkdownEditor
                                id="first-editor"
                                disabled={true}
                                markdown="# Header 1"
                            />
                            <MarkdownEditor.MarkdownEditor
                                id="second-editor"
                                disabled={true}
                                markdown="# Header 2"
                            />
                        </>,
                    );
                });
                await React.act(async () => {
                    document
                        .getElementById("first-editor")!
                        .dispatchEvent(
                            new MouseEvent("dblclick", { bubbles: true }),
                        );
                });

                await React.act(async () => {
                    document
                        .getElementById("second-editor")!
                        .dispatchEvent(
                            new MouseEvent("dblclick", { bubbles: true }),
                        );
                });
                await React.act(async () => {
                    Vitest.vi.advanceTimersByTime(5000);
                });
                Vitest.vi.useRealTimers();

                Vitest.expect(
                    document.getElementById("first-editor")!.innerHTML,
                ).toBe("<h1>Header 1</h1>\n");
                const openEditors = monaco.editor.getEditors();
                const textsBeingEdited = openEditors.map((editor) =>
                    editor.getValue(),
                );
                Vitest.expect(textsBeingEdited).toEqual(["# Header 2"]);
            },
        );
    });
});

Vitest.describe("MarkdownEditor text locator", () => {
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

    Vitest.it("names the function that locates its text", async () => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={true}
                    markdown="111 *222* 333"
                />,
            );
        });

        Vitest.expect(
            document
                .querySelector("[data-text-locator]")!
                .getAttribute("data-text-locator"),
        ).toBe("rectanglesOfRenderedText");
    });

    Vitest.it(
        "locates the drawn text of the markdown characters it is given",
        async () => {
            const getClientRects = Vitest.vi
                .spyOn(Range.prototype, "getClientRects")
                .mockReturnValue([
                    { left: 10, right: 40, top: 100, bottom: 118 },
                ] as unknown as DOMRectList);
            await React.act(async () => {
                root.render(
                    <MarkdownEditor.MarkdownEditor
                        disabled={true}
                        markdown="111 *222* 333"
                    />,
                );
            });
            const textLocatorElement = document.querySelector(
                "[data-text-locator]",
            ) as unknown as Record<
                string,
                (from: number, to: number) => unknown
            >;

            const textRectangles = textLocatorElement.rectanglesOfRenderedText(
                4,
                9,
            );

            Vitest.expect(textRectangles).toEqual([
                { left: 10, top: 100, right: 40, bottom: 118 },
            ]);
            Vitest.expect(getClientRects.mock.contexts.at(-1)!.toString()).toBe(
                "222",
            );
        },
    );
});
