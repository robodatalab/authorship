import * as Vitest from "vitest";
import { vi } from "vitest";
import * as MonacoEditorDouble from "../markdown/monaco_editor_double";
import * as AuthorFileEditorCharacterCell from "../../../extension/webview/cell_types/AuthorFileEditorCharacterCell";
import * as MarkdownEditorMediator from "../../../extension/webview/markdown/MarkdownEditorMediator";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import type * as CharacterCell from "authordoc/storydoc/cells/character_cell";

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

const VARN_FOR_MOTHERHOOD = `<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: salient-concept id="k2" title="The promise" -->

A promise is kept whatever it costs.

<!-- cell: character id="v1" title="Varn" concepts="k1" -->

She left the fleet.
`;

Vitest.describe("a character cell", () => {
    let posted: unknown[] = [];
    let root: ReactDomClient.Root;

    async function mountTheCharacter(written: string): Promise<void> {
        posted = [];
        document.body.innerHTML = "";
        const container = document.createElement("div");
        document.body.append(container);
        root = ReactDomClient.createRoot(container);
        const story = Storydoc.Document.deserialize(written);
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator onEditingTheCell={() => undefined}>
                    <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                        cell={story.cellWithId("v1") as CharacterCell.CharacterCell}
                        story={story}
                        sendMessagesToVscode={(message) => posted.push(message)}
                    />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
    }

    async function click(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });
    }

    Vitest.it("lists the concepts the character supports by their titles", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);

        const supported = [
            ...document.querySelectorAll(
                ".author-file-editor-character-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown",
            ),
        ].map((concept) => concept.textContent);
        Vitest.expect(supported).toEqual(["Motherhood"]);
    });

    Vitest.it("asks for the concept chosen to be supported", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);
        await click(
            document.querySelector(
                ".author-file-editor-character-concepts .author-file-editor-cell-reference-chosen",
            )!,
        );

        await click(
            document.querySelector(
                ".author-file-editor-character-concepts .author-file-editor-cell-references-to-choose .author-file-editor-story-annotation-passage-shown",
            )!,
        );

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "addConceptToCharacter",
                commandArguments: { characterCellId: "v1", conceptCellId: "k2" },
            },
        ]);
    });

    Vitest.it("shows an X on the button that lists the concepts to choose, while the list is open", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);
        const listButton = document.querySelector(
            ".author-file-editor-character-concepts .author-file-editor-cell-reference-chosen",
        )!;

        await click(listButton);

        Vitest.expect([listButton.getAttribute("aria-label"), listButton.querySelector("i")!.className]).toEqual([
            "Close the list without choosing",
            "codicon codicon-close",
        ]);
    });

    Vitest.it("closes the concepts to choose when the X is clicked, leaving the concepts the character supports as they are", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);
        const listButton = document.querySelector(
            ".author-file-editor-character-concepts .author-file-editor-cell-reference-chosen",
        )!;
        await click(listButton);

        await click(listButton);

        const listed = document.querySelector(
            ".author-file-editor-character-concepts .author-file-editor-cell-references-to-choose",
        );
        const supported = [
            ...document.querySelectorAll(
                ".author-file-editor-character-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown",
            ),
        ].map((concept) => concept.textContent);
        Vitest.expect([listed, supported, posted]).toEqual([null, ["Motherhood"], []]);
    });

    Vitest.it("asks for a concept to stop being supported", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);

        await click(
            document.querySelector(
                ".author-file-editor-character-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-removed",
            )!,
        );

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "removeConceptFromCharacter",
                commandArguments: { characterCellId: "v1", conceptCellId: "k1" },
            },
        ]);
    });

    Vitest.it("keeps the concepts the character supports when it is renamed", async () => {
        await mountTheCharacter(VARN_FOR_MOTHERHOOD);
        const nameBox = document.querySelector<HTMLInputElement>(
            ".author-file-editor-cell-field-input",
        )!;
        const setTheValue = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
        )!.set!;

        await React.act(async () => {
            setTheValue.call(nameBox, "Captain Varn");
            nameBox.dispatchEvent(new Event("input", { bubbles: true }));
        });

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "replaceCell",
                commandArguments: {
                    cell: '<!-- cell: character id="v1" title="Captain Varn" concepts="k1" -->\n\nShe left the fleet.\n',
                },
            },
        ]);
    });
});
