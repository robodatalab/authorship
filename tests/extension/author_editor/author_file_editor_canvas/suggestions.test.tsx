import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import * as CellZoomController from "../../../../extension/webview/controllers/cell_zoom_controller";
import * as PlaceCell from "authordoc/cells/place_cell";
import * as CellTextChanged from "authordoc/changes/cell_text_changed";
import * as Diff from "authordoc/diff";
import * as Suggestion from "authordoc/suggestion";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe(
    "the suggestions on the cells, left for the author to review",
    () => {
        const ONE_CHANGED = new Suggestion.Suggestion(
            "one",
            new Diff.AuthorDocDiff([
                new CellTextChanged.CellTextChanged("one", 3, "", ", changed"),
            ]),
        );
        const TWO_CHANGED = new Suggestion.Suggestion(
            "two",
            new Diff.AuthorDocDiff([
                new CellTextChanged.CellTextChanged("two", 3, "", ", changed"),
            ]),
        );

        Vitest.afterEach(() => vi.restoreAllMocks());

        Vitest.it(
            "draws every suggested cell as it is given, in a frame with buttons to accept and reject it in its footer",
            async () => {
                await CanvasTestHarness.mountCanvas({
                    cells: [
                        CanvasTestHarness.markdownCell("one, changed", "one"),
                        CanvasTestHarness.markdownCell("two"),
                    ],
                    suggestions: [ONE_CHANGED],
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
                await CanvasTestHarness.mountCanvas({
                    cells: [CanvasTestHarness.markdownCell("one")],
                    suggestions: [ONE_CHANGED],
                });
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
                const marsDescribed = new CellTextChanged.CellTextChanged(
                    "m",
                    0,
                    "",
                    "red",
                );
                const earthDescribed = new CellTextChanged.CellTextChanged(
                    "e",
                    0,
                    "",
                    "blue",
                );
                const hellasBasinDescribed =
                    new CellTextChanged.CellTextChanged("h", 0, "", "dusty");
                const marsDiff = new Diff.AuthorDocDiff([marsDescribed]);
                const earthDiff = new Diff.AuthorDocDiff([earthDescribed]);
                const hellasBasinDiff = new Diff.AuthorDocDiff([
                    hellasBasinDescribed,
                ]);
                await CanvasTestHarness.mountCanvas({
                    cells: [
                        new PlaceCell.PlaceCell("mars", "", false, null, "m"),
                        new PlaceCell.PlaceCell("earth", "", false, null, "e"),
                        new PlaceCell.PlaceCell(
                            "Hellas Basin",
                            "",
                            false,
                            null,
                            "h",
                            "m",
                        ),
                    ],
                    cellDrawings: {
                        place: () => (
                            <AuthorFileEditorCell.AuthorFileEditorCell />
                        ),
                    },
                    suggestions: [
                        new Suggestion.Suggestion("m", marsDiff),
                        new Suggestion.Suggestion("e", earthDiff),
                        new Suggestion.Suggestion("h", hellasBasinDiff),
                    ],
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
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("one"),
                    CanvasTestHarness.markdownCell("two"),
                ],
                suggestions: [ONE_CHANGED, TWO_CHANGED],
            });

            const counted = document.querySelector(
                ".author-file-editor-main-menu .author-file-editor-suggestion-navigator-count",
            );
            Vitest.expect(counted?.textContent).toBe("2 suggestions");
        });
    },
);
