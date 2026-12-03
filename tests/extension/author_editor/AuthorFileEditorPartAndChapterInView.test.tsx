import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorPartAndChapterInView from "../../../extension/webview/author_editor/AuthorFileEditorPartAndChapterInView";
import type * as Cell from "authordoc/storydoc/cell";
import * as Storydoc from "authordoc/storydoc";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const A_DOCUMENT_IN_TWO_PARTS = Storydoc.Document
    .deserialize(`<!-- cell: title-page id="title" -->
<!-- cell: part id="p1" title="The Morning" -->
<!-- cell: chapter id="c1" title="Waking" -->
<!-- cell: markdown id="m1" -->
<!-- cell: chapter id="c2" title="Breakfast" -->
<!-- cell: markdown id="m2" -->
<!-- cell: part id="p2" title="The Evening" -->
<!-- cell: chapter id="c3" title="Drinks" -->
<!-- cell: markdown id="m3" -->
`);
const A_STORY_IN_TWO_PARTS = [...A_DOCUMENT_IN_TWO_PARTS.cells];

async function draw(
    cellIdInView: string | undefined,
    cells: Cell.Cell[] = A_STORY_IN_TWO_PARTS,
    wordsInTheDocument = 0,
): Promise<void> {
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    await React.act(async () => {
        ReactDomClient.createRoot(container).render(
            <AuthorFileEditorPartAndChapterInView.AuthorFileEditorPartAndChapterInView
                cells={cells}
                cellIdInView={cellIdInView}
                wordsInTheDocument={wordsInTheDocument}
            />,
        );
    });
}

async function saidAbout(
    cellIdInView: string | undefined,
    cells: Cell.Cell[] = A_STORY_IN_TWO_PARTS,
): Promise<string> {
    await draw(cellIdInView, cells);
    return (
        document.querySelector(".author-file-editor-part-and-chapter-said")
            ?.textContent ?? ""
    );
}

Vitest.describe("the part and chapter the author is looking at", () => {
    Vitest.it("names the part and the chapter the cell stands in", async () => {
        Vitest.expect(await saidAbout("m3")).toBe("The Evening / Drinks");
    });

    Vitest.it(
        "names the chapter the author is looking at as that chapter",
        async () => {
            Vitest.expect(await saidAbout("c2")).toBe(
                "The Morning / Breakfast",
            );
        },
    );

    Vitest.it(
        "names the part alone until the first chapter of it",
        async () => {
            Vitest.expect(await saidAbout("p2")).toBe("The Evening");
        },
    );

    Vitest.it(
        "names the chapter alone in a story nobody divided into parts",
        async () => {
            const storyOfOneChapter = Storydoc.Document
                .deserialize(`<!-- cell: chapter id="c1" title="Waking" -->
<!-- cell: markdown id="m1" -->
`);
            Vitest.expect(
                await saidAbout("m1", [...storyOfOneChapter.cells]),
            ).toBe("Waking");
        },
    );

    Vitest.it(
        "says untitled for a section the author has not named",
        async () => {
            const storyOfAnUntitledChapter = Storydoc.Document
                .deserialize(`<!-- cell: chapter id="c1" -->
<!-- cell: markdown id="m1" -->
`);
            Vitest.expect(
                await saidAbout("m1", [...storyOfAnUntitledChapter.cells]),
            ).toBe("Untitled");
        },
    );

    Vitest.it(
        "says nothing above the first part and the first chapter",
        async () => {
            Vitest.expect(await saidAbout("title")).toBe("");
        },
    );

    Vitest.it("says nothing until a cell is in view", async () => {
        Vitest.expect(await saidAbout(undefined)).toBe("");
    });

    Vitest.it(
        "says nothing about a cell the document has not got",
        async () => {
            Vitest.expect(await saidAbout("nowhere")).toBe("");
        },
    );
});

Vitest.describe("the words of the whole document", () => {
    Vitest.it("are said beside the part and the chapter", async () => {
        await draw("m3", A_STORY_IN_TWO_PARTS, 12043);
        Vitest.expect(
            document.querySelector(".author-file-editor-words-in-the-document")
                ?.textContent,
        ).toBe("12,043 words");
    });

    Vitest.it(
        "are said even where no part or chapter stands above",
        async () => {
            await draw("title", A_STORY_IN_TWO_PARTS, 7);
            Vitest.expect(
                document.querySelector(
                    ".author-file-editor-part-and-chapter-said",
                ),
            ).toBeNull();
            Vitest.expect(
                document.querySelector(
                    ".author-file-editor-words-in-the-document",
                )?.textContent,
            ).toBe("7 words");
        },
    );
});
