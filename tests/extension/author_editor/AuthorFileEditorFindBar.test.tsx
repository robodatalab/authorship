import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";

import { useAuthorFileEditorFind } from "../../../extension/webview/author_editor/AuthorFileEditorFindBar";
import { CellZoomController } from "../../../extension/webview/controllers/cell_zoom_controller";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe("finding in the document", () => {
    it("zooms on the text of the match the author stands on, then on the next one", async () => {
        const zoomOnCellText = vi
            .spyOn(CellZoomController, "zoomOnCellText")
            .mockImplementation(() => undefined);
        function Finds() {
            useAuthorFileEditorFind(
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
        const root = createRoot(container);
        await act(async () => {
            root.render(<Finds />);
        });

        await act(async () => {
            document.dispatchEvent(
                new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
            );
        });
        await act(async () => {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "F3" }));
        });
        const zoomed = [...zoomOnCellText.mock.calls];
        zoomOnCellText.mockRestore();
        await act(async () => {
            root.unmount();
        });

        expect(zoomed).toEqual([
            ["c1", 4, 7],
            ["c2", 9, 12],
        ]);
    });
});
