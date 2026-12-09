import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as TextEdit from "../../../extension/webview/components/TextEdit";

Vitest.describe("TextEdit", () => {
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

    Vitest.it("shows the document's text", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });

        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        Vitest.expect(textEdit.value).toBe("abc");
    });

    Vitest.it("sends every typed text", async () => {
        const sentTexts: string[] = [];
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit
                    id="tested-text-edit"
                    text="abc"
                    onTextChanged={(text) => {
                        sentTexts.push(text);
                    }}
                />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;

        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcde");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        Vitest.expect(sentTexts).toEqual(["abcd", "abcde"]);
    });

    Vitest.it("shows typed text before the document changes", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;

        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        Vitest.expect(textEdit.value).toBe("abcd");
    });

    Vitest.it("keeps later typing when the document catches up with earlier typing", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcde");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abcd" onTextChanged={() => {}} />,
            );
        });

        Vitest.expect(textEdit.value).toBe("abcde");
    });

    Vitest.it("shows a change made elsewhere", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });

        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="xyz" onTextChanged={() => {}} />,
            );
        });

        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        Vitest.expect(textEdit.value).toBe("xyz");
    });

    Vitest.it("shows a change made elsewhere after the document caught up with the typing", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abcd" onTextChanged={() => {}} />,
            );
        });

        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="xyz" onTextChanged={() => {}} />,
            );
        });

        Vitest.expect(textEdit.value).toBe("xyz");
    });

    Vitest.it("keeps typing the document has not caught up with over a change made elsewhere", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });

        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="xyz" onTextChanged={() => {}} />,
            );
        });

        Vitest.expect(textEdit.value).toBe("abcd");
    });

    Vitest.it("shows a change made elsewhere after the document caught up with the same text typed twice", async () => {
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        const textEdit = document.getElementById("tested-text-edit") as HTMLTextAreaElement;
        const valueProperty = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abc");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            valueProperty.set!.call(textEdit, "abcd");
            textEdit.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abcd" onTextChanged={() => {}} />,
            );
        });
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abc" onTextChanged={() => {}} />,
            );
        });
        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="abcd" onTextChanged={() => {}} />,
            );
        });

        await React.act(async () => {
            root.render(
                <TextEdit.TextEdit id="tested-text-edit" text="xyz" onTextChanged={() => {}} />,
            );
        });

        Vitest.expect(textEdit.value).toBe("xyz");
    });
});
