import unittest

from server.publishing import document_to_epub_content_converter
from authordoc.storydoc import cells


class CellExportOrder(unittest.TestCase):
    def test_the_front_matter_opens_the_book_and_the_about_page_closes_it(self) -> None:
        about = cells.AboutCell(authors_bio="I live by the sea.")
        blurb = cells.BlurbCell(blurb_text="A lantern, and a stair.")
        contents = cells.TableOfContentsCell()
        title_page = cells.TitlePageCell(title="Book")
        chapter = cells.ChapterCell("One")

        in_export_order = document_to_epub_content_converter.cell_export_order_of([about, blurb, contents, title_page, chapter])

        self.assertEqual(in_export_order, [title_page, contents, blurb, chapter, about])

    def test_the_story_keeps_the_order_it_was_written_in(self) -> None:
        one = cells.ChapterCell("One")
        prose = cells.MarkdownCell("The lantern.")
        two = cells.ChapterCell("Two")

        in_export_order = document_to_epub_content_converter.cell_export_order_of([one, prose, two])

        self.assertEqual(in_export_order, [one, prose, two])

    def test_a_picture_the_document_opens_with_stays_first(self) -> None:
        picture = cells.ImageCell("art.png")
        chapter = cells.ChapterCell("One")
        title_page = cells.TitlePageCell(title="Book")

        in_export_order = document_to_epub_content_converter.cell_export_order_of([picture, chapter, title_page])

        self.assertEqual(in_export_order, [picture, title_page, chapter])

    def test_the_disclaimer_keeps_the_place_the_author_gave_it(self) -> None:
        chapter = cells.ChapterCell("One")
        disclaimer = cells.DisclaimerCell(disclaimer_text="All fiction.")
        title_page = cells.TitlePageCell(title="Book")

        in_export_order = document_to_epub_content_converter.cell_export_order_of([chapter, disclaimer, title_page])

        self.assertEqual(in_export_order, [title_page, chapter, disclaimer])

    def test_only_the_first_of_a_kind_is_moved(self) -> None:
        chapter = cells.ChapterCell("One")
        first_contents = cells.TableOfContentsCell()
        second_contents = cells.TableOfContentsCell()

        in_export_order = document_to_epub_content_converter.cell_export_order_of([chapter, first_contents, second_contents])

        self.assertEqual(in_export_order, [first_contents, chapter, second_contents])


if __name__ == "__main__":
    unittest.main()
