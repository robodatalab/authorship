import unittest

from tests.server import epub_exporter_util
from authordoc import storydoc
import authordoc.storydoc.cells


def document(*cells: storydoc.Cell) -> storydoc.Document:
    """A document written the way the format writes one."""
    return storydoc.Document.from_cells(list(cells))


class Chapters(unittest.TestCase):
    def test_a_chapter_per_chapter_cell(self) -> None:
        chapters = epub_exporter_util.chapters_of(
            document(
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.MarkdownCell("a"),
                authordoc.storydoc.cells.ChapterCell("Two"),
                authordoc.storydoc.cells.MarkdownCell("b"),
            )
        )
        self.assertEqual([c.title for c in chapters], ["One", "Two"])

    def test_front_matter_before_the_first_chapter_is_not_a_chapter(self) -> None:
        chapters = epub_exporter_util.chapters_of(
            document(
                authordoc.storydoc.cells.TitlePageCell(title="Book"),
                authordoc.storydoc.cells.MarkdownCell("intro"),
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.MarkdownCell("prose"),
            )
        )
        # The book's title opens the title page, not a chapter of its own.
        self.assertEqual([c.title for c in chapters], ["One"])

    def test_a_document_with_no_chapter_cells_has_no_chapters(self) -> None:
        chapters = epub_exporter_util.chapters_of(document(authordoc.storydoc.cells.MarkdownCell("just some prose\nand more")))
        self.assertEqual(chapters, [])

    def test_a_heading_in_the_prose_is_prose(self) -> None:
        # The kind is the cell's identity; what someone wrote in a paragraph is
        # not a place in the book.
        chapters = epub_exporter_util.chapters_of(document(authordoc.storydoc.cells.MarkdownCell("## Not A Chapter\n\nprose")))
        self.assertEqual(chapters, [])

    def test_the_prose_under_a_chapter_is_its_body(self) -> None:
        chapters = epub_exporter_util.chapters_of(
            document(
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.MarkdownCell("first"),
                authordoc.storydoc.cells.MarkdownCell("second"),
            )
        )
        self.assertEqual(chapters[0].body_lines, ["first", "second"])

    def test_chapters_are_numbered_in_order(self) -> None:
        chapters = epub_exporter_util.chapters_of(
            document(
                authordoc.storydoc.cells.ChapterCell("A"),
                authordoc.storydoc.cells.MarkdownCell("x"),
                authordoc.storydoc.cells.ChapterCell("B"),
                authordoc.storydoc.cells.MarkdownCell("y"),
            )
        )
        self.assertEqual(
            [c.filename for c in chapters],
            ["chap_000.xhtml", "chap_001.xhtml"],
        )

    def test_a_page_between_two_chapters_is_not_part_of_either(self) -> None:
        # A disclaimer carries prose of its own, and that prose is the page's,
        # never the chapter it happens to follow.
        chapters = epub_exporter_util.chapters_of(
            document(
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.MarkdownCell("prose"),
                authordoc.storydoc.cells.DisclaimerCell(title="Disclaimer", disclaimer_text="All fiction."),
                authordoc.storydoc.cells.ChapterCell("Two"),
                authordoc.storydoc.cells.MarkdownCell("more"),
            )
        )
        self.assertEqual([c.body_lines for c in chapters], [["prose"], ["more"]])


if __name__ == "__main__":
    unittest.main()
