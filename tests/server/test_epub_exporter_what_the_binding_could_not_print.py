"""Tests for binding a story document into an EPUB.

The documents are built through `Document.save` rather than written out by hand,
so a change to how the format is written cannot leave these testing a layout that
no longer exists. Each one is built where a real book is built — in a directory,
from a file — because the cover is a path the document points at.
"""

import tempfile
import unittest
import pathlib

from server.publishing import tools
from authordoc import storydoc
import authordoc.storydoc.cells


def placed(root: pathlib.Path, *cells: storydoc.Cell, name: str = "story") -> storydoc.Document:
    """A document on disk, so the cover art it points at can be looked for."""
    path = root / f"{name}{storydoc.EXTENSION}"
    storydoc.Document.from_cells(list(cells), path).save()
    return storydoc.Document.load(path)


def filled_title_page(**over: str) -> storydoc.Cell:
    said = {
        "title": "Book",
        "subtitle": "A Story",
        "author": "A. Writer",
        "publisher": "A Press",
        "date": "2026-09-02",
    }
    said.update(over)
    return authordoc.storydoc.cells.TitlePageCell(**said)


class WhatTheBindingCouldNotPrint(unittest.TestCase):
    """The judgements `read_book` already makes, now that it keeps them.

    Every one of these was decided while binding and thrown away: a book went out
    short of a section and said nothing about it.
    """

    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.root = pathlib.Path(self._dir.name)

    def missing_cell_content(self, *cells: storydoc.Cell) -> dict[str, list[str]]:
        found = tools.can_convert_to_epub(placed(self.root, *cells))
        return {item.kind: item.needs for item in found.missing_cell_content}

    def test_a_title_page_nobody_filled_in(self) -> None:
        said = self.missing_cell_content(authordoc.storydoc.cells.TitlePageCell(title="Untitled"))
        self.assertEqual(
            said[authordoc.storydoc.cells.TITLE_PAGE],
            ["title", "subtitle", "author", "publisher", "date"],
        )

    def test_it_names_only_the_fields_that_are_empty(self) -> None:
        said = self.missing_cell_content(filled_title_page(author="", date="   "))
        self.assertEqual(said[authordoc.storydoc.cells.TITLE_PAGE], ["author", "date"])

    def test_a_version_is_never_wanted(self) -> None:
        # A fact about an edition, like an ISBN, not a thing a book waits for.
        said = self.missing_cell_content(filled_title_page(version=""))
        self.assertNotIn(authordoc.storydoc.cells.TITLE_PAGE, said)

    def test_an_isbn_is_never_wanted(self) -> None:
        # Many editions have none, so it is not a fact a book waits for.
        said = self.missing_cell_content(filled_title_page())
        self.assertNotIn(authordoc.storydoc.cells.TITLE_PAGE, said)

    def test_an_about_page_with_nothing_on_it(self) -> None:
        # `build_about_page` already answers None here.
        said = self.missing_cell_content(authordoc.storydoc.cells.AboutCell())
        self.assertEqual(said[authordoc.storydoc.cells.ABOUT], [tools.TEXT])

    def test_an_about_page_with_only_a_link_is_written(self) -> None:
        said = self.missing_cell_content(authordoc.storydoc.cells.AboutCell(website="https://x.com"))
        self.assertNotIn(authordoc.storydoc.cells.ABOUT, said)

    def test_an_empty_blurb(self) -> None:
        said = self.missing_cell_content(authordoc.storydoc.cells.BlurbCell())
        self.assertEqual(said[authordoc.storydoc.cells.BLURB], [tools.TEXT])

    def test_the_table_of_contents_is_never_wanting(self) -> None:
        # It is built from the chapters whatever the cell holds.
        said = self.missing_cell_content(authordoc.storydoc.cells.TableOfContentsCell())
        self.assertNotIn(authordoc.storydoc.cells.TABLE_OF_CONTENTS, said)

    def test_a_section_that_is_not_there_has_no_missing_content(self) -> None:
        said = self.missing_cell_content(authordoc.storydoc.cells.ChapterCell("One"))
        self.assertEqual(said, {})

    def test_a_disclaimer_is_not_a_section_the_book_requires(self) -> None:
        said = self.missing_cell_content(authordoc.storydoc.cells.DisclaimerCell(), authordoc.storydoc.cells.ChapterCell("One"))
        self.assertNotIn(authordoc.storydoc.cells.DISCLAIMER, said)


if __name__ == "__main__":
    unittest.main()
