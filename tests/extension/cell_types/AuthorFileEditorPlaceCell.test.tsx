import * as Vitest from "vitest";
import { vi } from "vitest";
import * as MonacoEditorDouble from "../markdown/monaco_editor_double";
import * as AuthorFileEditorPlaceCell from "../../../extension/webview/cell_types/AuthorFileEditorPlaceCell";
import * as MarkdownEditorMediator from "../../../extension/webview/markdown/MarkdownEditorMediator";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import type * as PlaceCell from "authordoc/storydoc/cells/place_cell";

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

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const THE_PLACES = `<!-- cell: place id="en" title="England" -->

<!-- cell: place id="hv" title="Hollowmere" parent="en" -->

A village of weavers.

<!-- cell: place id="ln" title="The lane" parent="hv" -->

<!-- cell: place id="hg" title="Harrowgate" -->
`;

Vitest.describe("a place cell", () => {
    let posted: unknown[] = [];
    let root: ReactDomClient.Root;

    async function mountThePlace(placeId: string): Promise<void> {
        posted = [];
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        root = ReactDomClient.createRoot(container);
        const story = Storydoc.Document.deserialize(THE_PLACES);
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator onEditingTheCell={() => undefined}>
                    <AuthorFileEditorPlaceCell.AuthorFileEditorPlaceCell
                        cell={story.cellWithId(placeId) as PlaceCell.PlaceCell}
                        sendMessagesToVscode={(message) => posted.push(message)}
                    />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
    }

    Vitest.it("keeps its parent when it is renamed", async () => {
        await mountThePlace("hv");
        const nameBox = document.querySelector<HTMLInputElement>(
            ".author-file-editor-cell-field-input",
        )!;
        const setTheValue = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!.set!;

        await React.act(async () => {
            setTheValue.call(nameBox, "Hollowmere village");
            nameBox.dispatchEvent(new Event("input", { bubbles: true }));
        });

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "replaceCell",
                commandArguments: {
                    cell: '<!-- cell: place id="hv" title="Hollowmere village" parent="en" -->\n\nA village of weavers.\n',
                },
            },
        ]);
    });
});
