import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MonacoEditorDouble from "./monaco_editor_double";
import * as CellMarkdownEditor from "../../../extension/webview/markdown/CellMarkdownEditor";
import * as CellTextLocator from "../../../extension/webview/markdown/CellTextLocator";
import * as SingleActiveCellEditor from "../../../extension/webview/markdown/SingleActiveCellEditor";

vi.mock(
    "monaco-editor/editor/contrib/multicursor/browser/multicursor.js",
    () => ({}),
);
vi.mock("monaco-editor/languages/definitions/markdown/markdown.js", () => ({
    conf: {},
    language: {},
}));
vi.mock("monaco-editor/editor/editor.api", async () =>
    MonacoEditorDouble.monacoEditorApi(),
);

Vitest.describe("CellTextLocator", () => {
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
        vi.restoreAllMocks();
    });

    Vitest.it.each([
        {
            name: "the text of the cell it was asked about",
            cellId: "first-editor",
            location: {
                startsAt: { x: 10, top: 100, bottom: 118 },
                endsAt: { x: 40, top: 118, bottom: 136 },
            },
        },
        {
            name: "nothing for a cell that has no editor",
            cellId: "second-editor",
            location: null,
        },
    ])("location of rendered text: $name", async ({ cellId, location }) => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 90, top: 100, bottom: 118 },
            { left: 5, right: 40, top: 118, bottom: 136 },
        ] as unknown as DOMRectList);
        const cellTextLocator =
            React.createRef<CellTextLocator.ComponentWithCellTextLocation>();
        await React.act(async () => {
            root.render(
                <SingleActiveCellEditor.SingleActiveCellEditor>
                    <CellTextLocator.CellTextLocator ref={cellTextLocator}>
                        <CellMarkdownEditor.CellMarkdownEditor id="first-editor">
                            {"111 222 333"}
                        </CellMarkdownEditor.CellMarkdownEditor>
                    </CellTextLocator.CellTextLocator>
                </SingleActiveCellEditor.SingleActiveCellEditor>,
            );
        });

        const locatedText = cellTextLocator.current!.locationOfRenderedText(
            cellId,
            4,
            7,
        );

        Vitest.expect(locatedText).toEqual(location);
    });
});
