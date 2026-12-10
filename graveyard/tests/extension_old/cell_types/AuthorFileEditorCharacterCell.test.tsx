import * as Vitest from "vitest";
import { vi } from "vitest";
import * as AuthorFileEditorCharacterCell from "../../../extension/webview/cell_types/AuthorFileEditorCharacterCell";
import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import * as React from "react";
import * as monaco from "monaco-editor/editor/editor.api";
import * as ReactDomClient from "react-dom/client";

import * as Storydoc from "authordoc/storydoc";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";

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
                <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                    cell={story.cellWithId("v1") as CharacterCell.CharacterCell}
                    story={story}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });
    }

    async function click(element: Element): Promise<void> {
        await React.act(async () => {
            element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });
    }

    Vitest.it(
        "lists the concepts the character supports by their titles",
        async () => {
            await mountTheCharacter(VARN_FOR_MOTHERHOOD);

            const supported = [
                ...document.querySelectorAll(
                    ".author-file-editor-character-concepts .author-file-editor-cell-references-referenced .author-file-editor-story-annotation-passage-shown",
                ),
            ].map((concept) => concept.textContent);
            Vitest.expect(supported).toEqual(["Motherhood"]);
        },
    );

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
                commandArguments: {
                    characterCellId: "v1",
                    conceptCellId: "k2",
                },
            },
        ]);
    });

    Vitest.it(
        "shows an X on the button that lists the concepts to choose, while the list is open",
        async () => {
            await mountTheCharacter(VARN_FOR_MOTHERHOOD);
            const listButton = document.querySelector(
                ".author-file-editor-character-concepts .author-file-editor-cell-reference-chosen",
            )!;

            await click(listButton);

            Vitest.expect([
                listButton.getAttribute("aria-label"),
                listButton.querySelector("i")!.className,
            ]).toEqual([
                "Close the list without choosing",
                "codicon codicon-close",
            ]);
        },
    );

    Vitest.it(
        "closes the concepts to choose when the X is clicked, leaving the concepts the character supports as they are",
        async () => {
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
            Vitest.expect([listed, supported, posted]).toEqual([
                null,
                ["Motherhood"],
                [],
            ]);
        },
    );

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
                commandArguments: {
                    characterCellId: "v1",
                    conceptCellId: "k1",
                },
            },
        ]);
    });

    Vitest.it(
        "keeps the concepts the character supports when it is renamed",
        async () => {
            await mountTheCharacter(VARN_FOR_MOTHERHOOD);
            const nameBox =
                document.querySelector<HTMLInputElement>(".form-control")!;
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
        },
    );
});

Vitest.describe("AuthorFileEditorCharacterCell", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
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

    Vitest.it("backstory rendered as markdown", async () => {
        const cell = new CharacterCell.CharacterCell(
            "",
            "# Header 1\nThis is regular text",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);

        await React.act(async () => {
            root.render(
                <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                    cell={cell}
                    story={story}
                    sendMessagesToVscode={() => undefined}
                />,
            );
        });

        Vitest.expect(
            document.getElementById("tested-component")!.innerHTML,
        ).toBe("<h1>Header 1</h1>\n<p>This is regular text</p>\n");
    });

    Vitest.it("typed backstory sent to the runtime", async () => {
        const cell = new CharacterCell.CharacterCell(
            "",
            "111 222 333",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);
        const sentMessages: unknown[] = [];
        await React.act(async () => {
            root.render(
                <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                    cell={cell}
                    story={story}
                    sendMessagesToVscode={(message) => {
                        sentMessages.push(message);
                    }}
                />,
            );
        });
        await React.act(async () => {
            document
                .getElementById("tested-component")!
                .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        });
        const openEditors = monaco.editor.getEditors();

        await React.act(async () => {
            openEditors[0].trigger("keyboard", "type", { text: "!" });
        });

        Vitest.expect(sentMessages).toEqual([
            {
                type: "typed",
                cellId: "tested-component",
                markdown: "!111 222 333",
            },
        ]);
    });

    Vitest.it("find matches highlighted", async () => {
        vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
            { left: 10, right: 40, top: 100, bottom: 118 },
        ] as unknown as DOMRectList);
        const cell = new CharacterCell.CharacterCell(
            "",
            "111 222 333",
            false,
            "tested-component",
        );
        const story = Storydoc.Document.fromCells([cell]);
        const findMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 0,
            endCharacterOffsetInCell: 3,
            wordsInTheCell: "111",
            isVisible: true,
        };
        const currentFindMatch = {
            cellId: "tested-component",
            startCharacterOffsetInCell: 8,
            endCharacterOffsetInCell: 11,
            wordsInTheCell: "333",
            isVisible: true,
        };

        await React.act(async () => {
            root.render(
                <AuthorFileEditorCell.AuthorFileEditorCellState
                    cellCommands={[]}
                    cellId="tested-component"
                    cellIsFolded={false}
                    timesTheHostWroteIt={0}
                    findMatches={[findMatch, currentFindMatch]}
                    currentFindMatch={currentFindMatch}
                    sendMessagesToVscode={() => undefined}
                >
                    <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                        cell={cell}
                        story={story}
                        sendMessagesToVscode={() => undefined}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellState>,
            );
        });

        const highlights = document.querySelectorAll(
            ".author-file-editor-find-match",
        );
        const highlightsHtml = Array.from(
            highlights,
            (highlight) => highlight.outerHTML,
        );
        Vitest.expect(highlightsHtml).toEqual([
            '<div class="author-file-editor-find-match" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
            '<div class="author-file-editor-find-match author-file-editor-find-match-current" style="left: 10px; top: 100px; width: 30px; height: 18px;"></div>',
        ]);
    });
});
