import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as LinterTooltip from "../../../extension/webview/linter/LinterTooltip";

Vitest.describe("LinterTooltip", () => {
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

    Vitest.it("error without a correct version", async () => {
        await React.act(async () => {
            root.render(
                <LinterTooltip.LinterTooltip
                    id="tested-component"
                    errors={[
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: true,
                            ruleThatFoundTheError: "aaa",
                            isAnErrorOf: "style",
                            reasonForError: "bbb",
                            correctVersion: "",
                        },
                    ]}
                />,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.textContent,
        ).toBe("stylebbb");
    });

    Vitest.it("fix callback", async () => {
        const onFixAsked = Vitest.vi.fn();
        await React.act(async () => {
            root.render(
                <LinterTooltip.LinterTooltip
                    id="tested-component"
                    errors={[
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "222",
                            isVisible: true,
                            ruleThatFoundTheError: "aaa",
                            isAnErrorOf: "style",
                            reasonForError: "bbb",
                            correctVersion: "ccc",
                        },
                    ]}
                    onFixAsked={onFixAsked}
                />,
            );
        });

        await React.act(async () => {
            document
                .getElementById("tested-component")!
                .querySelector("button")!
                .dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });

        Vitest.expect(onFixAsked.mock.calls).toEqual([
            [
                {
                    cellId: "c1",
                    startCharacterOffsetInCell: 4,
                    endCharacterOffsetInCell: 7,
                    wordsInTheCell: "222",
                    isVisible: true,
                    ruleThatFoundTheError: "aaa",
                    isAnErrorOf: "style",
                    reasonForError: "bbb",
                    correctVersion: "ccc",
                },
            ],
        ]);
    });
});
