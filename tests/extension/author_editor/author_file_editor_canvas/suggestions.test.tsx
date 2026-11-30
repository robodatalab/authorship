import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { AuthorFileEditorCell } from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import { PlaceCell } from "authordoc/cells/place_cell";
import { CellTextChanged } from "authordoc/changes/cell_text_changed";
import { AuthorDocDiff } from "authordoc/diff";
import { Suggestion } from "authordoc/suggestion";
import { markdownCell, mountCanvas, posted } from "./canvas_test_harness";

describe("the suggestions on the cells, left for the author to review", () => {
    const ONE_CHANGED = new Suggestion(
        "one",
        new AuthorDocDiff([new CellTextChanged("one", 3, "", ", changed")]),
    );
    const TWO_CHANGED = new Suggestion(
        "two",
        new AuthorDocDiff([new CellTextChanged("two", 3, "", ", changed")]),
    );

    afterEach(() => vi.restoreAllMocks());

    it("draws every suggested cell as it is given, in a frame with buttons to accept and reject it in its footer", async () => {
        await mountCanvas({
            cells: [markdownCell("one, changed", "one"), markdownCell("two")],
            suggestions: [ONE_CHANGED],
        });

        const drawn = [
            ...document.querySelectorAll(
                ".author-file-editor-manuscript-pane .test-cell",
            ),
        ].map((cell) => cell.textContent);
        const suggestionsDrawn = [
            ...document.querySelectorAll(".author-file-editor-suggestion"),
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
        expect([drawn, suggestionsDrawn]).toEqual([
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
    });

    it.each([
        ["accepting", "Accept the suggestion", "accept"],
        ["rejecting", "Reject the suggestion", "reject"],
    ])("%s a suggestion answers for its cell", async (_, label, verdict) => {
        await mountCanvas({
            cells: [markdownCell("one")],
            suggestions: [ONE_CHANGED],
        });
        const button = document.querySelector(
            `[data-suggestion-id="one"] [aria-label="${label}"]`,
        ) as HTMLButtonElement;

        await act(async () => button.click());

        expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "reviewTheSuggestion",
                commandArguments: { cellId: "one", verdict },
            },
        ]);
    });

    it.each([
        ["next", "Next suggestion", ["m", "h", "e", "m"]],
        ["previous", "Previous suggestion", ["e", "h", "m", "e"]],
    ])(
        "the %s suggestion button goes through the suggestions in the order they appear on the page, starting over after the last",
        async (_, label, expected) => {
            const scrollIntoView = vi.fn();
            Element.prototype.scrollIntoView = scrollIntoView;
            const marsDescribed = new CellTextChanged("m", 0, "", "red");
            const earthDescribed = new CellTextChanged("e", 0, "", "blue");
            const hellasBasinDescribed = new CellTextChanged(
                "h",
                0,
                "",
                "dusty",
            );
            const marsDiff = new AuthorDocDiff([marsDescribed]);
            const earthDiff = new AuthorDocDiff([earthDescribed]);
            const hellasBasinDiff = new AuthorDocDiff([hellasBasinDescribed]);
            await mountCanvas({
                cells: [
                    new PlaceCell("mars", "", false, null, "m"),
                    new PlaceCell("earth", "", false, null, "e"),
                    new PlaceCell("Hellas Basin", "", false, null, "h", "m"),
                ],
                cellDrawings: { place: () => <AuthorFileEditorCell /> },
                suggestions: [
                    new Suggestion("m", marsDiff),
                    new Suggestion("e", earthDiff),
                    new Suggestion("h", hellasBasinDiff),
                ],
            });
            const button = document.querySelector(
                `.author-file-editor-main-menu [aria-label="${label}"]`,
            ) as HTMLButtonElement;

            await act(async () => button.click());
            await act(async () => button.click());
            await act(async () => button.click());
            await act(async () => button.click());

            const broughtIntoView = scrollIntoView.mock.contexts.map((drawn) =>
                (drawn as Element).getAttribute("data-suggestion-id"),
            );
            expect(broughtIntoView).toEqual(expected);
        },
    );

    it("brings the next suggestion in with the top of its frame at the top of the pane", async () => {
        const scrollIntoView = vi.fn();
        Element.prototype.scrollIntoView = scrollIntoView;
        await mountCanvas({
            cells: [markdownCell("one")],
            suggestions: [ONE_CHANGED],
        });
        const button = document.querySelector(
            '.author-file-editor-main-menu [aria-label="Next suggestion"]',
        ) as HTMLButtonElement;

        await act(async () => button.click());

        expect(scrollIntoView.mock.calls).toEqual([
            [{ block: "start", behavior: "smooth" }],
        ]);
    });

    it("counts the suggestions in the main menu", async () => {
        await mountCanvas({
            cells: [markdownCell("one"), markdownCell("two")],
            suggestions: [ONE_CHANGED, TWO_CHANGED],
        });

        const counted = document.querySelector(
            ".author-file-editor-main-menu .author-file-editor-suggestion-navigator-count",
        );
        expect(counted?.textContent).toBe("2 suggestions");
    });
});
