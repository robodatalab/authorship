import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import * as CellZoomController from "../../../../extension/webview/controllers/cell_zoom_controller";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe(
    "the suggestions on the cells, left for the author to review",
    () => {
        Vitest.afterEach(() => vi.restoreAllMocks());

        Vitest.it(
            "draws every suggested cell as it is given, in a frame with buttons to accept and reject it in its footer",
            async () => {
                const one = CanvasTestHarness.markdownCell("one");
                one.startSuggestion();
                one.setMarkdownText("one, changed");
                await CanvasTestHarness.mountCanvas({
                    cells: [one, CanvasTestHarness.markdownCell("two")],
                });

                const drawn = [
                    ...document.querySelectorAll(
                        ".author-file-editor-manuscript-pane .test-cell",
                    ),
                ].map((cell) => cell.textContent);
                const suggestionsDrawn = [
                    ...document.querySelectorAll(
                        ".author-file-editor-suggestion",
                    ),
                ].map((drawnSuggestion) => [
                    drawnSuggestion.getAttribute("data-suggestion-id"),
                    drawnSuggestion.querySelector(
                        ".author-file-editor-suggestion-says",
                    )!.textContent,
                    drawnSuggestion.querySelector(
                        ".author-file-editor-suggestion-proposed",
                    )!.textContent,
                    [
                        ...drawnSuggestion.querySelectorAll(
                            ".author-file-editor-suggestion-footer button",
                        ),
                    ].map((button) => button.getAttribute("aria-label")),
                ]);
                Vitest.expect([drawn, suggestionsDrawn]).toEqual([
                    ["one, changed", "two"],
                    [
                        [
                            "one",
                            "Suggested change",
                            "one, changed",
                            ["Accept the suggestion", "Reject the suggestion"],
                        ],
                    ],
                ]);
            },
        );

        Vitest.it.each([
            ["accepting", "Accept the suggestion", "accept"],
            ["rejecting", "Reject the suggestion", "reject"],
        ])(
            "%s a suggestion answers for its cell",
            async (_, label, verdict) => {
                const one = CanvasTestHarness.markdownCell("one");
                one.startSuggestion();
                one.setMarkdownText("one, changed");
                await CanvasTestHarness.mountCanvas({ cells: [one] });
                const button = document.querySelector(
                    `[data-suggestion-id="one"] [aria-label="${label}"]`,
                ) as HTMLButtonElement;

                await React.act(async () => button.click());

                Vitest.expect(CanvasTestHarness.posted).toEqual([
                    {
                        type: "invoke",
                        commandName: "reviewTheSuggestion",
                        commandArguments: { cellId: "one", verdict },
                    },
                ]);
            },
        );

        Vitest.it.each([
            ["next", "Next suggestion", ["m", "h", "e", "m"]],
            ["previous", "Previous suggestion", ["e", "h", "m", "e"]],
        ])(
            "the %s suggestion button goes through the suggestions in the order they appear on the page, starting over after the last",
            async (_, label, expected) => {
                const zoomOnCell = vi
                    .spyOn(CellZoomController.CellZoomController, "zoomOnCell")
                    .mockImplementation(() => undefined);
                const mars = new PlaceCell.PlaceCell("mars", "", false, "m");
                mars.startSuggestion();
                mars.setDescription("red");
                const earth = new PlaceCell.PlaceCell("earth", "", false, "e");
                earth.startSuggestion();
                earth.setDescription("blue");
                const hellasBasin = new PlaceCell.PlaceCell(
                    "Hellas Basin",
                    "",
                    false,
                    "h",
                    "m",
                );
                hellasBasin.startSuggestion();
                hellasBasin.setDescription("dusty");
                await CanvasTestHarness.mountCanvas({
                    cells: [mars, earth, hellasBasin],
                    cellDrawings: {
                        place: () => (
                            <AuthorFileEditorCell.AuthorFileEditorCell />
                        ),
                    },
                });
                const button = document.querySelector(
                    `.author-file-editor-main-menu [aria-label="${label}"]`,
                ) as HTMLButtonElement;

                await React.act(async () => button.click());
                await React.act(async () => button.click());
                await React.act(async () => button.click());
                await React.act(async () => button.click());

                const zoomed = zoomOnCell.mock.calls.map(([cellId]) => cellId);
                zoomOnCell.mockRestore();
                Vitest.expect(zoomed).toEqual(expected);
            },
        );

        Vitest.it("counts the suggestions in the main menu", async () => {
            const one = CanvasTestHarness.markdownCell("one");
            one.startSuggestion();
            one.setMarkdownText("one, changed");
            const two = CanvasTestHarness.markdownCell("two");
            two.startSuggestion();
            two.setMarkdownText("two, changed");
            await CanvasTestHarness.mountCanvas({ cells: [one, two] });

            const counted = document.querySelector(
                ".author-file-editor-main-menu .author-file-editor-suggestion-navigator-count",
            );
            Vitest.expect(counted?.textContent).toBe("2 suggestions");
        });
    },
);
