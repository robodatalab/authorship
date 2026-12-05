import * as Vitest from "vitest";

import * as BookLayoutReport from "../../../extension/vscode_runtime/publish/book_layout_report";
import type * as AboutCell from "authordoc/storydoc/cells/about_cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as ImageCell from "authordoc/storydoc/cells/image_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import type * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as Parser from "authordoc/storydoc/parser";
import * as UnknownCell from "authordoc/storydoc/cells/unknown_cell";

function report(over: Partial<BookLayoutReport.BookLayoutReport> = {}): BookLayoutReport.BookLayoutReport {
    return {
        ready_to_export: false,
        missing_cells: [],
        missing_cell_content: [],
        ...over,
    };
}

Vitest.describe("cellsWithMissingCellsAppended — the document with a blank for each missing cell", () => {
    Vitest.it("keeps the author’s own cells in the order they wrote them", () => {
        const cells = [
            new ImageCell.ImageCell("art/mine.png"),
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("The lantern."),
        ];
        const withMissingCells = BookLayoutReport.cellsWithMissingCellsAppended(cells, []);
        Vitest.expect(withMissingCells).toEqual(cells);
    });

    Vitest.it("appends a blank for each missing cell, in the order the server names them", () => {
        const chapter = new ChapterCell.ChapterCell("One");
        const withMissingCells = BookLayoutReport.cellsWithMissingCellsAppended(
            [chapter],
            ["contents", "about"],
        );
        Vitest.expect(withMissingCells[0]).toBe(chapter);
        const kinds = withMissingCells.map((cell) => {
            const cellAsWritten = cell.serialize();
            const kind = Parser.deserializeKind(cellAsWritten);
            return kind;
        });
        Vitest.expect(kinds).toEqual([
            ChapterCell.CHAPTER,
            "contents",
            "about",
        ]);
        const blankTableOfContents = withMissingCells[1] as TableOfContentsCell.TableOfContentsCell;
        const blankAbout = withMissingCells[2] as AboutCell.AboutCell;
        Vitest.expect(blankTableOfContents.tableOfContentsText).toBe("");
        Vitest.expect(blankAbout.authorsBio).toBe("");
    });

    Vitest.it("carries a kind it has never heard of", () => {
        const strange = new UnknownCell.UnknownCell("epigraph", {}, "Whom the gods…");
        Vitest.expect(BookLayoutReport.cellsWithMissingCellsAppended([strange], [])).toEqual([strange]);
    });
});

Vitest.describe("wordsForWhatIsMissing — what a section wants, in the author’s words", () => {
    Vitest.it("names a field as the server names it", () => {
        Vitest.expect(BookLayoutReport.wordsForWhatIsMissing(["title", "author"])).toBe(
            "title, author",
        );
    });

    Vitest.it("says what is wanted when it is not typed into a box", () => {
        Vitest.expect(BookLayoutReport.wordsForWhatIsMissing(["text"])).toBe("something written in it");
    });
});

Vitest.describe("askedBeforeBinding — what the author is asked when the book will not bind", () => {
    Vitest.it("tells the two faults apart", () => {
        const { message, detail } = BookLayoutReport.askedBeforeBinding(
            "story.author",
            report({
                missing_cells: ["contents", "blurb"],
                missing_cell_content: [{ kind: "title-page", needs: ["author", "date"] }],
            }),
        );
        Vitest.expect(message).toBe("story.author is not ready to bind.");
        Vitest.expect(detail).toContain("Missing: contents, blurb");
        Vitest.expect(detail).toContain("title-page needs author, date");
    });

    Vitest.it("says a section is not filled in even when nothing is missing", () => {
        const { detail } = BookLayoutReport.askedBeforeBinding(
            "story.author",
            report({ missing_cell_content: [{ kind: "title-page", needs: ["author"] }] }),
        );
        Vitest.expect(detail).not.toContain("Missing:");
        Vitest.expect(detail).toContain("title-page needs author");
    });

    Vitest.it("says that fixing does not export, and exporting does not fix", () => {
        const { detail } = BookLayoutReport.askedBeforeBinding(
            "story.author",
            report({ missing_cells: ["contents"] }),
        );
        Vitest.expect(detail).toContain("It does not export.");
        Vitest.expect(detail).toContain("Export Anyway binds the book as it stands.");
    });
});

Vitest.describe("saidAfterLayingOut — what the author is told once it is laid out", () => {
    Vitest.it("names what was written in and says the rest is marked", () => {
        Vitest.expect(
            BookLayoutReport.saidAfterLayingOut(
                "story.author",
                report({
                    missing_cells: ["contents", "blurb"],
                    missing_cell_content: [{ kind: "blurb", needs: ["text"] }],
                }),
            ),
        ).toBe(
            "Added contents, blurb in story.author. " +
                "The sections still to write are marked.",
        );
    });

    Vitest.it("says nothing about marks when nothing is left to write", () => {
        const toldTheAuthor = BookLayoutReport.saidAfterLayingOut(
            "story.author",
            report({ missing_cells: ["contents"] }),
        );
        Vitest.expect(toldTheAuthor).toBe("Added contents in story.author.");
    });
});

Vitest.describe("kindsStillToWrite — what the page marks", () => {
    Vitest.it("is the kinds the server named, and nothing else", () => {
        Vitest.expect(
            BookLayoutReport.kindsStillToWrite(
                report({
                    missing_cell_content: [
                        { kind: "blurb", needs: ["text"] },
                        { kind: "title-page", needs: ["author"] },
                    ],
                }),
            ),
        ).toEqual(["blurb", "title-page"]);
    });

    Vitest.it("is empty for a document with everything written", () => {
        Vitest.expect(BookLayoutReport.kindsStillToWrite(report({ ready_to_export: true }))).toEqual([]);
    });
});
