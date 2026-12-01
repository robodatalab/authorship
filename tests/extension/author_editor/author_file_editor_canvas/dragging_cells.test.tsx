import * as Vitest from "vitest";
import * as React from "react";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import * as CharacterCell from "authordoc/cells/character_cell";
import * as PlaceCell from "authordoc/cells/place_cell";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("moving cells by dragging them", () => {
    const DRAWN_WITH_THEIR_ACTIONS: CanvasTestHarness.CellDrawings = {
        markdown: () => <AuthorFileEditorCell.AuthorFileEditorCell />,
        character: () => <AuthorFileEditorCell.AuthorFileEditorCell />,
        place: () => <AuthorFileEditorCell.AuthorFileEditorCell />,
    };

    const THE_STORY = [
        new PlaceCell.PlaceCell("Harrowgate", "", false, null, "hg"),
        new PlaceCell.PlaceCell("England", "", false, null, "en"),
        new PlaceCell.PlaceCell("Hollowmere", "", false, null, "hv", "en"),
        new PlaceCell.PlaceCell("The lane", "", false, null, "ln", "hv"),
        new CharacterCell.CharacterCell("Varn", "", false, null, "v1"),
        CanvasTestHarness.markdownCell("She saw the door.", "m1"),
    ];

    const FIRST_GAP_OF_THE_METADATA =
        ".author-file-editor-metadata-pane > ul > li:first-child > .author-file-editor-cell-drop-zone";
    const FIRST_GAP_OF_THE_MANUSCRIPT =
        ".author-file-editor-manuscript-pane > ul > li:first-child > .author-file-editor-cell-drop-zone";
    const FIRST_GAP_WITHIN_ENGLAND =
        "li[data-cell-id='en'] > .author-file-editor-place-scope > li:first-child > .author-file-editor-cell-drop-zone";

    async function dragAndDrop(
        draggedId: string,
        droppedOnSelector: string,
    ): Promise<void> {
        const dataTransfer = {
            setData: () => undefined,
            effectAllowed: "",
            dropEffect: "",
        };
        const handle = document.querySelector(
            `li[data-cell-id='${draggedId}'] .author-file-editor-cell-drag-handle`,
        )!;
        const droppedOn = document.querySelector(droppedOnSelector)!;
        await React.act(async () => {
            const dragStarted = new Event("dragstart", { bubbles: true });
            handle.dispatchEvent(Object.assign(dragStarted, { dataTransfer }));
        });
        await React.act(async () => {
            const draggedOver = new Event("dragover", {
                bubbles: true,
                cancelable: true,
            });
            droppedOn.dispatchEvent(
                Object.assign(draggedOver, { dataTransfer }),
            );
        });
        await React.act(async () => {
            const dropped = new Event("drop", {
                bubbles: true,
                cancelable: true,
            });
            droppedOn.dispatchEvent(Object.assign(dropped, { dataTransfer }));
        });
    }

    Vitest.it("draws every place under the place it lies within", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: THE_STORY,
            cellDrawings: DRAWN_WITH_THEIR_ACTIONS,
        });

        const nestedUnder = [
            ...document.querySelectorAll(".author-file-editor-place-scope"),
        ].map((scope) => [
            scope.parentElement!.getAttribute("data-cell-id"),
            [...scope.querySelectorAll(":scope > li[data-cell-id]")].map(
                (nested) => nested.getAttribute("data-cell-id"),
            ),
        ]);

        Vitest.expect(nestedUnder).toEqual([
            ["en", ["hv"]],
            ["hv", ["ln"]],
        ]);
    });

    Vitest.it.each([
        [
            "a cell dropped in a gap, to stand before the cell after the gap",
            "v1",
            FIRST_GAP_OF_THE_METADATA,
            [
                {
                    type: "invoke",
                    commandName: "moveCell",
                    commandArguments: { cellId: "v1", beforeCellId: "hg" },
                },
            ],
        ],
        [
            "a place dropped in a gap outside every place, out of the place it lies within",
            "ln",
            FIRST_GAP_OF_THE_METADATA,
            [
                {
                    type: "invoke",
                    commandName: "movePlace",
                    commandArguments: {
                        placeCellId: "ln",
                        beforeCellId: "hg",
                        parentCellId: "",
                    },
                },
            ],
        ],
        [
            "a place dropped in a gap within a place, within that place",
            "hg",
            FIRST_GAP_WITHIN_ENGLAND,
            [
                {
                    type: "invoke",
                    commandName: "movePlace",
                    commandArguments: {
                        placeCellId: "hg",
                        beforeCellId: "hv",
                        parentCellId: "en",
                    },
                },
            ],
        ],
        [
            "a place dropped onto a place, within it after the places already in it",
            "hg",
            "li[data-cell-id='hv']",
            [
                {
                    type: "invoke",
                    commandName: "movePlace",
                    commandArguments: {
                        placeCellId: "hg",
                        beforeCellId: "v1",
                        parentCellId: "hv",
                    },
                },
            ],
        ],
        [
            "nothing for a place dropped onto a place within it",
            "en",
            "li[data-cell-id='ln']",
            [],
        ],
        [
            "nothing for a place dropped onto itself",
            "en",
            "li[data-cell-id='en']",
            [],
        ],
        [
            "nothing for a cell dropped in the other pane",
            "v1",
            FIRST_GAP_OF_THE_MANUSCRIPT,
            [],
        ],
        [
            "nothing for a cell that is not a place dropped within a place",
            "v1",
            FIRST_GAP_WITHIN_ENGLAND,
            [],
        ],
        [
            "nothing for a cell that is not a place dropped onto a place",
            "v1",
            "li[data-cell-id='hg']",
            [],
        ],
    ])("asks to move %s", async (_, draggedId, droppedOnSelector, expected) => {
        await CanvasTestHarness.mountCanvas({
            cells: THE_STORY,
            cellDrawings: DRAWN_WITH_THEIR_ACTIONS,
        });

        await dragAndDrop(draggedId, droppedOnSelector);

        Vitest.expect(CanvasTestHarness.posted).toEqual(expected);
    });

    Vitest.it("outlines where the cell dragged would land", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: THE_STORY,
            cellDrawings: DRAWN_WITH_THEIR_ACTIONS,
        });
        const dataTransfer = {
            setData: () => undefined,
            effectAllowed: "",
            dropEffect: "",
        };
        await React.act(async () => {
            const dragStarted = new Event("dragstart", { bubbles: true });
            document
                .querySelector(
                    "li[data-cell-id='hg'] .author-file-editor-cell-drag-handle",
                )!
                .dispatchEvent(Object.assign(dragStarted, { dataTransfer }));
        });

        await React.act(async () => {
            const draggedOver = new Event("dragover", {
                bubbles: true,
                cancelable: true,
            });
            document
                .querySelector("li[data-cell-id='hv']")!
                .dispatchEvent(Object.assign(draggedOver, { dataTransfer }));
        });

        const outlined = [
            ...document.querySelectorAll(
                ".author-file-editor-cell-drop-zone-aimed-at",
            ),
        ].map((aimedAt) => aimedAt.getAttribute("data-cell-id"));
        Vitest.expect(outlined).toEqual(["hv"]);
    });
});
