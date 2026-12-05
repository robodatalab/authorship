import * as Vitest from "vitest";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("adding a cell", () => {
    Vitest.it(
        "asks for the kind of cell the button was drawn from",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [CanvasTestHarness.markdownCell("one")],
                cellTypes: [
                    CanvasTestHarness.cellType("markdown", "primary"),
                    CanvasTestHarness.cellType("chapter", "primary"),
                ],
            });

            await CanvasTestHarness.click(
                CanvasTestHarness.insertMenus()[0].querySelectorAll(
                    "button",
                )[1],
            );

            Vitest.expect(CanvasTestHarness.posted).toEqual([
                {
                    type: "invoke",
                    commandName: "insertCell",
                    commandArguments: {
                        beforeCellId: "one",
                        cellKind: "chapter",
                    },
                },
            ]);
        },
    );

    Vitest.it("asks each menu for the cell it inserts before", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("one"),
                CanvasTestHarness.markdownCell("two"),
            ],
        });

        for (const menu of CanvasTestHarness.insertMenus()) {
            await CanvasTestHarness.click(menu.querySelector("button")!);
        }

        Vitest.expect(
            CanvasTestHarness.posted.map(
                (invocation) => invocation.commandArguments.beforeCellId,
            ),
        ).toEqual(["one", "two", null]);
    });

    Vitest.it(
        "holds a kind that is not primary behind the ellipsis",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [],
                cellTypes: [
                    CanvasTestHarness.cellType("markdown", "primary"),
                    CanvasTestHarness.cellType("cover", "secondary"),
                ],
            });

            const menu = CanvasTestHarness.insertMenus()[0];
            Vitest.expect(menu.querySelectorAll("button")).toHaveLength(2);
            Vitest.expect(
                menu.querySelector(
                    ".author-file-editor-insert-cell-menu-dropdown",
                ),
            ).toBeNull();

            await CanvasTestHarness.click(menu.querySelectorAll("button")[1]);

            const dropdown = menu.querySelector(
                ".author-file-editor-insert-cell-menu-dropdown",
            )!;
            Vitest.expect(dropdown).not.toBeNull();
            await CanvasTestHarness.click(dropdown.querySelector("button")!);
            Vitest.expect(
                CanvasTestHarness.posted[0].commandArguments.cellKind,
            ).toBe("cover");
        },
    );

    Vitest.it("draws no ellipsis when every kind is primary", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [],
            cellTypes: [CanvasTestHarness.cellType("markdown", "primary")],
        });
        Vitest.expect(
            CanvasTestHarness.insertMenus()[0].querySelector(
                ".author-file-editor-insert-cell-menu-overflow",
            ),
        ).toBeNull();
    });
});
