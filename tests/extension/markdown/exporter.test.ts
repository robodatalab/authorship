import * as Vitest from "vitest";

import * as Exporter from "../../../extension/vscode_runtime/markdown/exporter";
import * as Storydoc from "authordoc/storydoc";
import * as Cell from "authordoc/storydoc/cell";

function cellsOf(text: string): readonly Cell.Cell[] {
    return Storydoc.Document.deserialize(text).cells;
}

function markdownOf(text: string): string {
    return Exporter.toMarkdown(cellsOf(text));
}

function withoutIds(authorText: string): string {
    return authorText.replace(/ id="[^"]*"/g, "");
}

Vitest.describe("what a document exports as", () => {
    Vitest.it("writes a markdown cell as its prose", () => {
        Vitest.expect(
            markdownOf("<!-- cell: markdown -->\n\nIt began badly.\n"),
        ).toBe("It began badly.\n");
    });

    Vitest.it(
        "writes a part as a second-level heading and a chapter as a third",
        () => {
            Vitest.expect(
                markdownOf(
                    '<!-- cell: part title="Book One" -->\n\n<!-- cell: chapter title="The First Night" -->\n',
                ),
            ).toBe("## Book One\n\n### The First Night\n");
        },
    );

    Vitest.it(
        "writes the title page as the name of the book and its credits",
        () => {
            Vitest.expect(
                markdownOf(
                    '<!-- cell: title-page title="Veriona" subtitle="A drama" author="Pierre" date="2026-08-17" -->\n',
                ),
            ).toBe("# Veriona\n\n*A drama*\n\nPierre · 2026-08-17\n");
        },
    );

    Vitest.it("writes a note as a comment no reader of the book sees", () => {
        Vitest.expect(
            markdownOf(
                "<!-- cell: note -->\n\n<!--\nRemember the lantern.\n-->\n",
            ),
        ).toBe("<!--\n<!--\nRemember the lantern.\n--&gt;\n-->\n");
    });

    Vitest.it(
        "writes nothing for the sections that are not in the book",
        () => {
            Vitest.expect(
                markdownOf(
                    "<!-- cell: blurb -->\n\nBuy it.\n\n<!-- cell: recap -->\n\nLast time.\n",
                ),
            ).toBe("");
        },
    );

    Vitest.it("writes nothing for a salient concept", () => {
        Vitest.expect(
            markdownOf(
                '<!-- cell: salient-concept title="Michael" -->\n\nSarah\'s husband.\n',
            ),
        ).toBe("");
    });

    Vitest.it(
        "writes the author's links under the heading, above what they wrote",
        () => {
            Vitest.expect(
                markdownOf(
                    '<!-- cell: about kdp="https://amazon.com/author/p" -->\n\nI write.\n',
                ),
            ).toBe(
                "### About the Author\n\n[Books on Amazon](https://amazon.com/author/p)\n\nI write.\n",
            );
        },
    );

    Vitest.it("writes nothing for an about with nothing in it", () => {
        Vitest.expect(markdownOf("<!-- cell: about -->\n")).toBe("");
    });

    Vitest.it("heads any other named page as a chapter is headed", () => {
        Vitest.expect(
            markdownOf(
                '<!-- cell: disclaimer title="Disclaimer" -->\n\nFiction.\n',
            ),
        ).toBe("### Disclaimer\n\nFiction.\n");
    });

    Vitest.it("writes an image as the picture it points at", () => {
        Vitest.expect(
            markdownOf('<!-- cell: image src="art/cover.jpg" -->\n'),
        ).toBe("![](art/cover.jpg)\n");
    });

    Vitest.it("writes nothing for an image nobody has pointed anywhere", () => {
        Vitest.expect(markdownOf("<!-- cell: image -->\n")).toBe("");
    });

    Vitest.it("writes nothing at all for a document with no cells", () => {
        Vitest.expect(markdownOf("")).toBe("");
    });
});

Vitest.describe("what a markdown manuscript imports as", () => {
    Vitest.it("reads a first-level heading as the title page", () => {
        Vitest.expect(withoutIds(Exporter.fromMarkdown("# Veriona\n"))).toBe(
            '<!-- cell: title-page title="Veriona" -->\n',
        );
    });

    Vitest.it("reads the three levels as title page, part and chapter", () => {
        Vitest.expect(
            withoutIds(
                Exporter.fromMarkdown(
                    "# Veriona\n\n## Book One\n\n### Night\n",
                ),
            ),
        ).toBe(
            '<!-- cell: title-page title="Veriona" -->\n\n<!-- cell: part title="Book One" -->\n\n<!-- cell: chapter title="Night" -->\n',
        );
    });

    Vitest.it(
        "reads the prose under a heading as a markdown cell of its own",
        () => {
            Vitest.expect(
                withoutIds(
                    Exporter.fromMarkdown("### Night\n\nIt began badly.\n"),
                ),
            ).toBe(
                '<!-- cell: chapter title="Night" -->\n\n<!-- cell: markdown -->\n\nIt began badly.\n',
            );
        },
    );

    Vitest.it("reads prose written before any heading", () => {
        Vitest.expect(
            withoutIds(Exporter.fromMarkdown("Loose.\n\n### Night\n")),
        ).toBe(
            '<!-- cell: markdown -->\n\nLoose.\n\n<!-- cell: chapter title="Night" -->\n',
        );
    });

    Vitest.it(
        "reads a deeper heading as prose, since the story has three levels",
        () => {
            Vitest.expect(
                withoutIds(Exporter.fromMarkdown("#### Deeper\n")),
            ).toBe("<!-- cell: markdown -->\n\n#### Deeper\n");
        },
    );

    Vitest.it("reads nothing out of an empty manuscript", () => {
        Vitest.expect(Exporter.fromMarkdown("")).toBe("");
    });
});

Vitest.describe("a manuscript that goes out and comes back", () => {
    Vitest.it("keeps the story's levels and its prose", () => {
        const authorText =
            '<!-- cell: part title="Book One" -->\n\n<!-- cell: chapter title="Night" -->\n\n<!-- cell: markdown -->\n\nIt began badly.\n';

        const cameBack = Exporter.fromMarkdown(markdownOf(authorText));

        Vitest.expect(withoutIds(cameBack)).toBe(authorText);
    });
});
