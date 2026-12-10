import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorFindBar from "../../../extension/webview/author_editor_old/AuthorFileEditorFindBar";
import * as ComponentZoomController from "../../../extension/webview/view_controllers/component_zoom_controller";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

Vitest.describe("finding in the document", () => {
    Vitest.it(
        "zooms on the text of the match the author stands on, then on the next one",
        async () => {
            const zoomOnText = vi
                .spyOn(
                    ComponentZoomController.ComponentZoomController,
                    "zoomOnText",
                )
                .mockImplementation(() => undefined);
            function Finds() {
                AuthorFileEditorFindBar.useAuthorFileEditorFind(
                    [
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 4,
                            endCharacterOffsetInCell: 7,
                            wordsInTheCell: "saw",
                            isVisible: true,
                        },
                        {
                            cellId: "c2",
                            startCharacterOffsetInCell: 9,
                            endCharacterOffsetInCell: 12,
                            wordsInTheCell: "saw",
                            isVisible: true,
                        },
                    ],
                    () => undefined,
                );
                return null;
            }
            document.body.innerHTML = "";
            const container = document.createElement("div");
            document.body.append(container);
            const root = ReactDomClient.createRoot(container);
            await React.act(async () => {
                root.render(<Finds />);
            });

            await React.act(async () => {
                document.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
                );
            });
            await React.act(async () => {
                document.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "F3" }),
                );
            });
            const zoomed = [...zoomOnText.mock.calls];
            zoomOnText.mockRestore();
            await React.act(async () => {
                root.unmount();
            });

            Vitest.expect(zoomed).toEqual([
                ["c1", 4, 7],
                ["c2", 9, 12],
            ]);
        },
    );
});

Vitest.describe("the find bar", () => {
    const SAW_IN_THE_FIRST_CELL = {
        cellId: "c1",
        startCharacterOffsetInCell: 4,
        endCharacterOffsetInCell: 7,
        wordsInTheCell: "saw",
        isVisible: true,
    };
    const SAW_IN_THE_SECOND_CELL = {
        cellId: "c2",
        startCharacterOffsetInCell: 9,
        endCharacterOffsetInCell: 12,
        wordsInTheCell: "saw",
        isVisible: true,
    };
    let root: ReactDomClient.Root;
    let askedFor: unknown[];
    let stepped: number[];

    async function mountTheFindBar(isReplaceShown: boolean): Promise<void> {
        askedFor = [];
        stepped = [];
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        root = ReactDomClient.createRoot(container);
        await React.act(async () => {
            root.render(
                <AuthorFileEditorFindBar.AuthorFileEditorFindBar
                    find={{
                        query: {
                            text: "saw",
                            matchCase: false,
                            wholeWord: false,
                            regex: false,
                        },
                        askFor: (query) => askedFor.push(query),
                        isSearching: true,
                        found: [SAW_IN_THE_FIRST_CELL, SAW_IN_THE_SECOND_CELL],
                        current: SAW_IN_THE_SECOND_CELL,
                        open: () => undefined,
                        close: () => undefined,
                        step: (by) => stepped.push(by),
                        replaceCurrent: () => undefined,
                        replaceEverywhere: () => undefined,
                        isReplaceShown,
                        showReplace: () => undefined,
                        lookedForBox: React.createRef<HTMLInputElement>(),
                    }}
                />,
            );
        });
    }

    Vitest.afterEach(() => React.act(() => root.unmount()));

    Vitest.it("says which of the matches the author stands on", async () => {
        await mountTheFindBar(false);

        Vitest.expect(
            document.querySelector(".input-group-text")!.textContent,
        ).toBe("2 of 2");
    });

    Vitest.it("asks again once an option is turned on", async () => {
        await mountTheFindBar(false);

        await React.act(async () => {
            document
                .querySelector<HTMLButtonElement>('[aria-label="Match Case"]')!
                .click();
        });

        Vitest.expect(askedFor).toEqual([
            { text: "saw", matchCase: true, wholeWord: false, regex: false },
        ]);
    });

    Vitest.it.each([
        ["Previous Match", -1],
        ["Next Match", 1],
    ])("%s steps through the matches", async (label, by) => {
        await mountTheFindBar(false);

        await React.act(async () => {
            document
                .querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
                .click();
        });

        Vitest.expect(stepped).toEqual([by]);
    });

    Vitest.it.each([
        [false, ["Find"]],
        [true, ["Find", "Replace"]],
    ])(
        "draws the replace box only while replace is shown (%s)",
        async (isReplaceShown, boxes) => {
            await mountTheFindBar(isReplaceShown);

            Vitest.expect(
                [...document.querySelectorAll(".form-control")].map((box) =>
                    box.getAttribute("aria-label"),
                ),
            ).toEqual(boxes);
        },
    );
});
