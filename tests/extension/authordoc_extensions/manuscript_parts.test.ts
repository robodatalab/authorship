import * as Vitest from "vitest";

import * as ManuscriptParts from "../../../extension/vscode_runtime/authordoc_extensions/manuscript_parts";
import * as AboutCell from "authordoc/storydoc/cells/about_cell";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as DividerCell from "authordoc/storydoc/cells/divider_cell";
import * as ImageCell from "authordoc/storydoc/cells/image_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";

Vitest.describe(
    "partBoilerplateOf — what stands before the story and after it",
    () => {
        Vitest.it("splits at the first chapter", () => {
            const { front, back } = ManuscriptParts.partBoilerplateOf([
                new ImageCell.ImageCell("cover.jpg"),
                new TitlePageCell.TitlePageCell("Veriona"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new AboutCell.AboutCell(
                    "",
                    "",
                    "",
                    "",
                    "A. Writer lives by the sea.",
                ),
            ]);
            Vitest.expect(front).toEqual([
                Vitest.expect.any(ImageCell.ImageCell),
                Vitest.expect.any(TitlePageCell.TitlePageCell),
            ]);
            Vitest.expect(back).toEqual([
                Vitest.expect.any(AboutCell.AboutCell),
            ]);
        });

        Vitest.it(
            "a story with no chapters has all of its part boilerplate in front",
            () => {
                const { front, back } = ManuscriptParts.partBoilerplateOf([
                    new TitlePageCell.TitlePageCell("V"),
                    new MarkdownCell.MarkdownCell("a"),
                ]);
                Vitest.expect(front).toEqual([
                    Vitest.expect.any(TitlePageCell.TitlePageCell),
                ]);
                Vitest.expect(back).toEqual([]);
            },
        );

        Vitest.it("takes nothing that is the story", () => {
            const { front, back } = ManuscriptParts.partBoilerplateOf([
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
            ]);
            Vitest.expect(front).toEqual([]);
            Vitest.expect(back).toEqual([]);
        });

        Vitest.it(
            "takes no part of the story, not even the parts it is divided into",
            () => {
                // A part standing before the first chapter is still the story, and travels
                // with the chapters it names rather than with every part of the book.
                const { front } = ManuscriptParts.partBoilerplateOf([
                    new TitlePageCell.TitlePageCell("Veriona"),
                    new PartCell.PartCell("Day One"),
                    new ChapterCell.ChapterCell("One"),
                ]);
                Vitest.expect(front).toEqual([
                    Vitest.expect.any(TitlePageCell.TitlePageCell),
                ]);
            },
        );
    },
);

Vitest.describe("intoParts — one file per Divider the author placed", () => {
    Vitest.it("cuts where a divider stands", () => {
        const cells = [
            new PartCell.PartCell("Day One"),
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("alpha"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Two"),
            new MarkdownCell.MarkdownCell("alpha"),
        ];
        const parts = ManuscriptParts.intoParts(cells);
        Vitest.expect(parts).toHaveLength(2);
        Vitest.expect(parts.map((held) => held.cells)).toEqual([
            [
                Vitest.expect.any(PartCell.PartCell),
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ],
            [
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ],
        ]);
    });

    Vitest.it(
        "cuts inside a chapter when that is where the divider stands",
        () => {
            // The author asked for a file that opens in the middle of a chapter, so
            // that is the file they get.
            const cells = [
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new MarkdownCell.MarkdownCell("beta"),
                new ChapterCell.ChapterCell("Two"),
            ];
            Vitest.expect(
                ManuscriptParts.intoParts(cells).map((held) => held.cells),
            ).toEqual([
                [
                    Vitest.expect.any(ChapterCell.ChapterCell),
                    Vitest.expect.any(MarkdownCell.MarkdownCell),
                ],
                [
                    Vitest.expect.any(MarkdownCell.MarkdownCell),
                    Vitest.expect.any(ChapterCell.ChapterCell),
                ],
            ]);
        },
    );

    Vitest.it("writes the divider into neither file", () => {
        const cells = [
            new ChapterCell.ChapterCell("One"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Two"),
        ];
        Vitest.expect(
            ManuscriptParts.intoParts(cells).flatMap((held) => held.cells),
        ).toEqual([
            Vitest.expect.any(ChapterCell.ChapterCell),
            Vitest.expect.any(ChapterCell.ChapterCell),
        ]);
    });

    Vitest.it("two dividers in a row cut once, leaving no empty file", () => {
        const cells = [
            new ChapterCell.ChapterCell("One"),
            new DividerCell.DividerCell(),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Two"),
        ];
        Vitest.expect(ManuscriptParts.intoParts(cells)).toHaveLength(2);
    });

    Vitest.it(
        "holds every chapter of a run in one file, however long it runs",
        () => {
            // Length has nothing to do with it any more: a part is a file because the
            // author said it is one.
            const cells = [
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("word ".repeat(9000)),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("word ".repeat(9000)),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Three"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            Vitest.expect(
                ManuscriptParts.intoParts(cells).map(
                    (held) =>
                        held.cells.filter(
                            (cell) => cell instanceof ChapterCell.ChapterCell,
                        ).length,
                ),
            ).toEqual([2, 1]);
        },
    );

    Vitest.it("a story with no dividers at all divides into nothing", () => {
        // Nowhere was named as a place to break, and one file holding the whole
        // story is not a division of it.
        const cells = [
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("alpha"),
            new ChapterCell.ChapterCell("Two"),
            new MarkdownCell.MarkdownCell("alpha"),
        ];
        Vitest.expect(ManuscriptParts.intoParts(cells)).toEqual([]);
    });

    Vitest.it("nothing to divide makes no parts", () => {
        Vitest.expect(ManuscriptParts.intoParts([])).toEqual([]);
    });

    Vitest.it("names the part every file stands in", () => {
        const cells = [
            new PartCell.PartCell("Day One"),
            new ChapterCell.ChapterCell("One"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Two"),
            new PartCell.PartCell("Day Two"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Three"),
        ];
        Vitest.expect(
            ManuscriptParts.intoParts(cells).map((held) => held.under),
        ).toEqual(["Day One", "Day One", "Day Two"]);
    });

    Vitest.it("a file cut before the first part stands under none", () => {
        const cells = [
            new ChapterCell.ChapterCell("Prologue"),
            new MarkdownCell.MarkdownCell("alpha"),
            new DividerCell.DividerCell(),
            new PartCell.PartCell("Day One"),
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("alpha"),
        ];
        Vitest.expect(
            ManuscriptParts.intoParts(cells).map((held) => held.under),
        ).toEqual(["", "Day One"]);
    });

    Vitest.it(
        "leaves the part boilerplate, the blurb and the story so far out of the story",
        () => {
            const cells = [
                new TitlePageCell.TitlePageCell("Veriona"),
                new RecapCell.RecapCell("", "She has lost her name."),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new BlurbCell.BlurbCell("A woman loses her name."),
                new ChapterCell.ChapterCell("Two"),
                new AboutCell.AboutCell(
                    "",
                    "",
                    "",
                    "",
                    "A. Writer lives by the sea.",
                ),
            ];
            Vitest.expect(
                ManuscriptParts.intoParts(cells).map((held) => held.cells),
            ).toEqual([
                [
                    Vitest.expect.any(ChapterCell.ChapterCell),
                    Vitest.expect.any(MarkdownCell.MarkdownCell),
                ],
                [Vitest.expect.any(ChapterCell.ChapterCell)],
            ]);
        },
    );

    Vitest.it("keeps a note with the chapter it was written under", () => {
        const cells = [
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("alpha"),
            new NoteCell.NoteCell("She has to find the letter here."),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("Two"),
        ];
        Vitest.expect(ManuscriptParts.intoParts(cells)[0].cells).toEqual([
            Vitest.expect.any(ChapterCell.ChapterCell),
            Vitest.expect.any(MarkdownCell.MarkdownCell),
            Vitest.expect.any(NoteCell.NoteCell),
        ]);
    });

    Vitest.it(
        "every cell lands in exactly one part, in the order it was written",
        () => {
            const cells = [
                new ChapterCell.ChapterCell("Prologue"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new PartCell.PartCell("Day One"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const titles = ManuscriptParts.intoParts(cells).flatMap((held) =>
                held.cells
                    .filter((cell) => cell instanceof ChapterCell.ChapterCell)
                    .map((cell) => cell.title),
            );
            Vitest.expect(titles).toEqual(["Prologue", "One", "Two"]);
        },
    );

    Vitest.it(
        "numbers the files across the whole division, not within each part",
        () => {
            // Every part is one file in one folder, so the numbering is the folder's
            // and the name of the story's part is what tells them apart.
            const cells = [
                new PartCell.PartCell("Day One"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new PartCell.PartCell("Day Two"),
                new ChapterCell.ChapterCell("Three"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const named = ManuscriptParts.intoParts(cells).map((held, at) =>
                ManuscriptParts.partTitle("Veriona", at + 1, held.under),
            );
            Vitest.expect(named).toEqual([
                "Veriona — Day One — Part 1",
                "Veriona — Day One — Part 2",
                "Veriona — Day Two — Part 3",
            ]);
        },
    );
});

Vitest.describe("partCells — a part as a document of its own", () => {
    Vitest.it(
        "carries the part boilerplate around its share of the story",
        () => {
            const cells = [
                new ImageCell.ImageCell("cover.jpg"),
                new TitlePageCell.TitlePageCell("Veriona", "A Queendom drama"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("beta"),
                new AboutCell.AboutCell(
                    "",
                    "",
                    "",
                    "",
                    "A. Writer lives by the sea.",
                ),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const second = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                2,
                parts[1],
            );

            Vitest.expect(second).toEqual([
                Vitest.expect.any(ImageCell.ImageCell),
                Vitest.expect.any(TitlePageCell.TitlePageCell),
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
                Vitest.expect.any(AboutCell.AboutCell),
            ]);
            const prose = second[3] as MarkdownCell.MarkdownCell;
            Vitest.expect(prose.markdownText).toBe("beta");
        },
    );

    Vitest.it(
        "carries a note into the part its chapter went to, and no other",
        () => {
            const note = new NoteCell.NoteCell(
                "She has to find the letter here.",
            );
            const cells = [
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                note,
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const parts = ManuscriptParts.intoParts(cells);

            Vitest.expect(parts).toHaveLength(2);
            Vitest.expect(
                ManuscriptParts.partCells(
                    ManuscriptParts.partBoilerplateOf(cells),
                    1,
                    parts[0],
                ),
            ).toContainEqual(note);
            Vitest.expect(
                ManuscriptParts.partCells(
                    ManuscriptParts.partBoilerplateOf(cells),
                    2,
                    parts[1],
                ),
            ).not.toContainEqual(note);
        },
    );

    Vitest.it(
        "renumbers the title page, and leaves the subtitle as it stands",
        () => {
            const cells = [
                new TitlePageCell.TitlePageCell("Veriona", "A Queendom drama"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const only = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                3,
                parts[0],
            );

            Vitest.expect(only[0]).toMatchObject({
                title: "Veriona — Part 3",
                subtitle: "A Queendom drama",
            });
        },
    );

    Vitest.it(
        "names a part by the story, the part of it it came from, and its number",
        () => {
            Vitest.expect(
                ManuscriptParts.partTitle("Veriona", 3, "Day One"),
            ).toBe("Veriona — Day One — Part 3");
            Vitest.expect(ManuscriptParts.partTitle("Story", 4)).toBe(
                "Story — Part 4",
            );
            Vitest.expect(ManuscriptParts.partTitle("", 2, "Day One")).toBe(
                "Day One — Part 2",
            );
            Vitest.expect(ManuscriptParts.partTitle("", 4)).toBe("Part 4");
        },
    );

    Vitest.it(
        "carries the name of the story’s part onto the title page",
        () => {
            const cells = [
                new TitlePageCell.TitlePageCell("Veriona"),
                new PartCell.PartCell("Day One"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const second = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                2,
                parts[1],
            );

            Vitest.expect(second[0]).toMatchObject({
                title: "Veriona — Day One — Part 2",
            });
        },
    );

    Vitest.it(
        "opens the first file with the part the story opens with, and no other",
        () => {
            const cells = [
                new TitlePageCell.TitlePageCell("Veriona"),
                new PartCell.PartCell("Day One"),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("alpha"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const partBoilerplate = ManuscriptParts.partBoilerplateOf(cells);

            Vitest.expect(
                ManuscriptParts.partCells(partBoilerplate, 1, parts[0]),
            ).toEqual([
                Vitest.expect.any(TitlePageCell.TitlePageCell),
                Vitest.expect.any(PartCell.PartCell),
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ]);
            Vitest.expect(
                ManuscriptParts.partCells(partBoilerplate, 2, parts[1]),
            ).toEqual([
                Vitest.expect.any(TitlePageCell.TitlePageCell),
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ]);
        },
    );

    Vitest.it("points the cover at art that is now a folder away", () => {
        // The parts sit in `parts/`; the art did not move with them.
        const cells = [
            new ImageCell.ImageCell("art/cover.jpg"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("alpha"),
        ];
        const parts = ManuscriptParts.intoParts(cells);
        const only = ManuscriptParts.partCells(
            ManuscriptParts.partBoilerplateOf(cells),
            1,
            parts[0],
        );

        Vitest.expect(only[0]).toMatchObject({ src: "../art/cover.jpg" });
    });

    Vitest.it(
        "points a picture standing in the prose at art a folder away too",
        () => {
            const cells = [
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new ImageCell.ImageCell("art/veriona.jpg"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const only = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                1,
                parts[0],
            );

            Vitest.expect(only).toEqual([
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
                Vitest.expect.any(ImageCell.ImageCell),
            ]);
            Vitest.expect(only[2]).toMatchObject({ src: "../art/veriona.jpg" });
        },
    );

    Vitest.it(
        "leaves a cover that already says where its art is from: https://art.example/c.jpg",
        () => {
            const cells = [
                new ImageCell.ImageCell("https://art.example/c.jpg"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("a"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const only = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                1,
                parts[0],
            );

            Vitest.expect(only[0]).toMatchObject({
                src: "https://art.example/c.jpg",
            });
        },
    );

    Vitest.it(
        "leaves a cover that already says where its art is from: /shared/art/c.jpg",
        () => {
            const cells = [
                new ImageCell.ImageCell("/shared/art/c.jpg"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("a"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            const only = ManuscriptParts.partCells(
                ManuscriptParts.partBoilerplateOf(cells),
                1,
                parts[0],
            );

            Vitest.expect(only[0]).toMatchObject({ src: "/shared/art/c.jpg" });
        },
    );

    Vitest.it("climbs one further out of a path that already climbs", () => {
        // Written from where the story stands, so a part stands one folder deeper.
        const cells = [
            new ImageCell.ImageCell("../shared/c.jpg"),
            new DividerCell.DividerCell(),
            new ChapterCell.ChapterCell("One"),
            new MarkdownCell.MarkdownCell("a"),
        ];
        const parts = ManuscriptParts.intoParts(cells);
        const only = ManuscriptParts.partCells(
            ManuscriptParts.partBoilerplateOf(cells),
            1,
            parts[0],
        );

        Vitest.expect(only[0]).toMatchObject({ src: "../../shared/c.jpg" });
    });

    Vitest.it(
        "a story with no part boilerplate is a part of nothing but chapters",
        () => {
            const cells = [
                new ChapterCell.ChapterCell("One"),
                new MarkdownCell.MarkdownCell("alpha"),
                new DividerCell.DividerCell(),
                new ChapterCell.ChapterCell("Two"),
                new MarkdownCell.MarkdownCell("beta"),
            ];
            const parts = ManuscriptParts.intoParts(cells);
            Vitest.expect(
                ManuscriptParts.partCells(
                    ManuscriptParts.partBoilerplateOf(cells),
                    1,
                    parts[0],
                ),
            ).toEqual([
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ]);
        },
    );
});

Vitest.describe("partFileName / partNumber — the files a division owns", () => {
    Vitest.it("writes the parts in the format the story is in", () => {
        Vitest.expect(ManuscriptParts.partFileName(1)).toBe("part_1.author");
        Vitest.expect(ManuscriptParts.partFileName(12)).toBe("part_12.author");
    });

    Vitest.it("reads back which part a file it wrote holds", () => {
        Vitest.expect(ManuscriptParts.partNumber("part_1.author")).toBe(1);
        Vitest.expect(ManuscriptParts.partNumber("part_12.author")).toBe(12);
    });

    Vitest.it("claims nothing else in the folder", () => {
        Vitest.expect(ManuscriptParts.partNumber("part_one.author")).toBeNull();
        Vitest.expect(ManuscriptParts.partNumber("notes.author")).toBeNull();
        Vitest.expect(
            ManuscriptParts.partNumber("part_1.author.bak"),
        ).toBeNull();
        Vitest.expect(
            ManuscriptParts.partNumber("draft_part_1.author"),
        ).toBeNull();
        Vitest.expect(ManuscriptParts.partNumber("part_1.md")).toBeNull();
    });

    Vitest.it(
        "orders a tenth part after a first, which the folder listing would not",
        () => {
            const names = ["part_10.author", "part_1.author", "part_2.author"];
            const sorted = [...names].sort(
                (a, b) =>
                    ManuscriptParts.partNumber(a)! -
                    ManuscriptParts.partNumber(b)!,
            );
            Vitest.expect(sorted).toEqual([
                "part_1.author",
                "part_2.author",
                "part_10.author",
            ]);
            Vitest.expect([...names].sort()).toEqual([
                "part_1.author",
                "part_10.author",
                "part_2.author",
            ]);
        },
    );
});
