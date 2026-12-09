import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";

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

        Vitest.expect(
            document.getElementById("tested-component")!.textContent,
        ).toBe("# Header 1\nThis is regular text");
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

    Vitest.it.each([
        { name: "read-only", disabled: true },
        { name: "editable", disabled: false },
    ])("children of the $name renderer", async ({ disabled }) => {
        await React.act(async () => {
            root.render(
                <MarkdownEditor.MarkdownEditor
                    disabled={disabled}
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
            Vitest.expect(
                document.getElementById("second-editor")!.textContent,
            ).toBe("# Header 2");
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
                Vitest.expect(
                    document.getElementById("second-editor")!.textContent,
                ).toBe("# Header 2");
            },
        );
    });
});
