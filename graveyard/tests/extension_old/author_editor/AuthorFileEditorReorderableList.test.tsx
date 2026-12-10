import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorReorderableList from "../../../extension/webview/author_editor_old/AuthorFileEditorReorderableList";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

Vitest.describe("a reorderable list", () => {
    let onMoved: Vitest.Mock;
    let drawBesideTheItems: Vitest.Mock;

    Vitest.afterEach(() => vi.restoreAllMocks());

    async function mountTheList(itemIds: string[]): Promise<void> {
        onMoved = vi.fn();
        drawBesideTheItems = vi.fn(() => null);
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        const root = ReactDomClient.createRoot(container);
        await React.act(async () => {
            root.render(
                <AuthorFileEditorReorderableList.AuthorFileEditorReorderableList
                    itemIds={itemIds}
                    onMoved={onMoved}
                    drawTheItem={(itemId, dragging) => (
                        <span
                            className="handle"
                            draggable
                            onDragStart={dragging.onDragStarted}
                            onDragEnd={dragging.onDragEnded}
                        >
                            {itemId}
                        </span>
                    )}
                    drawBesideTheItems={drawBesideTheItems}
                />,
            );
        });
    }

    async function dispatch(
        element: Element,
        eventType: string,
    ): Promise<void> {
        const event = new MouseEvent(eventType, { bubbles: true });
        await React.act(async () => {
            element.dispatchEvent(event);
        });
    }

    function itemsShown(): string[] {
        const items = document.querySelectorAll(
            ".author-file-editor-reorderable-list-item",
        );
        return [...items].map((item) => item.textContent ?? "");
    }

    function itemsMarkedDragged(): boolean[] {
        const items = document.querySelectorAll(
            ".author-file-editor-reorderable-list-item",
        );
        return [...items].map((item) =>
            item.classList.contains(
                "author-file-editor-reorderable-list-item-dragged",
            ),
        );
    }

    Vitest.it("draws an item for every id, in their order", async () => {
        await mountTheList(["a", "b", "c"]);

        Vitest.expect(itemsShown()).toEqual(["a", "b", "c"]);
    });

    Vitest.it(
        "lets an item be dragged only by what it hands the drag to",
        async () => {
            await mountTheList(["a", "b", "c"]);

            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );
            const draggable = [...items].map((item) =>
                item.getAttribute("draggable"),
            );
            Vitest.expect(draggable).toEqual([null, null, null]);
        },
    );

    Vitest.it.each([
        { dragged: 1, droppedOn: 0, itemId: "b", inPlaceOfItemId: "a" },
        { dragged: 0, droppedOn: 2, itemId: "a", inPlaceOfItemId: "c" },
        { dragged: 2, droppedOn: 1, itemId: "c", inPlaceOfItemId: "b" },
    ])(
        "asks for the item $itemId dragged to take the place of the item $inPlaceOfItemId dropped on",
        async ({ dragged, droppedOn, itemId, inPlaceOfItemId }) => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[dragged], "dragstart");
            await dispatch(items[droppedOn], "dragenter");
            await dispatch(items[droppedOn], "drop");

            Vitest.expect(onMoved.mock.calls).toEqual([
                [itemId, inPlaceOfItemId],
            ]);
        },
    );

    Vitest.it("moves nothing when an item is dropped on itself", async () => {
        await mountTheList(["a", "b", "c"]);
        const handles = document.querySelectorAll(".handle");
        const items = document.querySelectorAll(
            ".author-file-editor-reorderable-list-item",
        );

        await dispatch(handles[0], "dragstart");
        await dispatch(items[0], "dragenter");
        await dispatch(items[0], "drop");

        Vitest.expect(onMoved).not.toHaveBeenCalled();
    });

    Vitest.it(
        "moves nothing once an item was let go outside the list",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[0], "dragstart");
            await dispatch(items[1], "dragenter");
            await dispatch(handles[0], "dragend");
            await dispatch(items[1], "drop");

            Vitest.expect(onMoved).not.toHaveBeenCalled();
        },
    );

    Vitest.it.each([
        {
            dragging: "the first item over the last",
            dragged: 0,
            draggedOver: 2,
            shown: ["b", "c", "a"],
        },
        {
            dragging: "the last item over the first",
            dragged: 2,
            draggedOver: 0,
            shown: ["c", "a", "b"],
        },
        {
            dragging: "the middle item over the first",
            dragged: 1,
            draggedOver: 0,
            shown: ["b", "a", "c"],
        },
        {
            dragging: "an item over itself",
            dragged: 1,
            draggedOver: 1,
            shown: ["a", "b", "c"],
        },
    ])(
        "shows where the item lands while dragging $dragging",
        async ({ dragged, draggedOver, shown }) => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[dragged], "dragstart");
            await dispatch(items[draggedOver], "dragenter");

            Vitest.expect(itemsShown()).toEqual(shown);
        },
    );

    Vitest.it(
        "keeps the item dragged where it landed while the item it displaced stays under the pointer",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[1], "dragstart");
            await dispatch(items[0], "dragenter");
            await dispatch(items[0], "dragenter");

            Vitest.expect(itemsShown()).toEqual(["b", "a", "c"]);
        },
    );

    Vitest.it(
        "asks for the item dragged to take the place of the item it displaced, though that item stayed under the pointer",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[1], "dragstart");
            await dispatch(items[0], "dragenter");
            await dispatch(items[0], "dragenter");
            await dispatch(items[0], "drop");

            Vitest.expect(onMoved.mock.calls).toEqual([["b", "a"]]);
        },
    );

    Vitest.it(
        "puts the item dragged back once the pointer moves from it onto the item it displaced",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[1], "dragstart");
            await dispatch(items[0], "dragenter");
            await dispatch(items[0], "dragenter");
            await dispatch(items[1], "dragenter");
            await dispatch(items[0], "dragenter");

            Vitest.expect(itemsShown()).toEqual(["a", "b", "c"]);
        },
    );

    Vitest.it(
        "marks only the item dragged, where it lands, while dragging",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[0], "dragstart");
            await dispatch(items[2], "dragenter");

            Vitest.expect(itemsMarkedDragged()).toEqual([false, false, true]);
        },
    );

    Vitest.it("marks no item once the drag ends", async () => {
        await mountTheList(["a", "b", "c"]);
        const handles = document.querySelectorAll(".handle");
        const items = document.querySelectorAll(
            ".author-file-editor-reorderable-list-item",
        );

        await dispatch(handles[0], "dragstart");
        await dispatch(items[2], "dragenter");
        await dispatch(handles[0], "dragend");

        Vitest.expect(itemsMarkedDragged()).toEqual([false, false, false]);
    });

    Vitest.it(
        "puts the item back once the drag ends outside the list",
        async () => {
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[0], "dragstart");
            await dispatch(items[2], "dragenter");
            await dispatch(handles[0], "dragend");

            Vitest.expect(itemsShown()).toEqual(["a", "b", "c"]);
        },
    );

    Vitest.it(
        "draws beside the items their order, with none dragged, and how tall each is, while nothing is dragged",
        async () => {
            vi.spyOn(
                HTMLElement.prototype,
                "offsetHeight",
                "get",
            ).mockReturnValue(100);
            await mountTheList(["a", "b", "c"]);

            Vitest.expect(drawBesideTheItems).toHaveBeenLastCalledWith(
                ["a", "b", "c"],
                null,
                [100, 100, 100],
            );
        },
    );

    Vitest.it(
        "draws beside the items the order they are shown in, the item dragged, and how tall each is, while dragging",
        async () => {
            vi.spyOn(
                HTMLElement.prototype,
                "offsetHeight",
                "get",
            ).mockReturnValue(100);
            await mountTheList(["a", "b", "c"]);
            const handles = document.querySelectorAll(".handle");
            const items = document.querySelectorAll(
                ".author-file-editor-reorderable-list-item",
            );

            await dispatch(handles[0], "dragstart");
            await dispatch(items[2], "dragenter");

            Vitest.expect(drawBesideTheItems).toHaveBeenLastCalledWith(
                ["b", "c", "a"],
                "a",
                [100, 100, 100],
            );
        },
    );
});
