import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorFindBar from "../../../extension/webview/author_editor/AuthorFileEditorFindBar";
import * as CellZoomController from "../../../extension/webview/controllers/cell_zoom_controller";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

Vitest.describe("finding in the document", () => {
    Vitest.it(
        "zooms on the text of the match the author stands on, then on the next one",
        async () => {
            const zoomOnCellText = vi
                .spyOn(CellZoomController.CellZoomController, "zoomOnCellText")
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
            const zoomed = [...zoomOnCellText.mock.calls];
            zoomOnCellText.mockRestore();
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
