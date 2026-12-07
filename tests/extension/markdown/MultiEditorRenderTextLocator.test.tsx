import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";
import * as MultiEditorRenderTextLocator from "../../../extension/webview/markdown/MultiEditorRenderTextLocator";

Vitest.describe("MultiEditorRenderTextLocator", () => {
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
            name: "the text of the editor it was asked about",
            editorId: "first-editor",
            location: {
                startsAt: { x: 10, top: 100, bottom: 118 },
                endsAt: { x: 40, top: 118, bottom: 136 },
            },
        },
        {
            name: "nothing for an id that no editor has",
            editorId: "second-editor",
            location: null,
        },
    ])("location of rendered text: $name", async ({ editorId, location }) => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 90, top: 100, bottom: 118 },
            { left: 5, right: 40, top: 118, bottom: 136 },
        ] as unknown as DOMRectList);
        const renderTextLocator =
            React.createRef<MultiEditorRenderTextLocator.IMultiEditorRenderTextLocator>();
        const TestedComponent = () => {
            const usedRenderTextLocator =
                MultiEditorRenderTextLocator.useMultiEditorRenderTextLocator();
            React.useImperativeHandle(
                renderTextLocator,
                () => usedRenderTextLocator,
            );
            return null;
        };
        await React.act(async () => {
            root.render(
                <MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
                    <MarkdownEditor.MarkdownEditor
                        id="first-editor"
                        disabled={true}
                        markdown="111 222 333"
                    />
                    <TestedComponent />
                </MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>,
            );
        });

        const locatedText = renderTextLocator.current!.locationOfRenderedText(
            editorId,
            4,
            7,
        );

        Vitest.expect(locatedText).toEqual(location);
    });
});
