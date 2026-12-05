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


class WhatStandsBetweenTheDocumentAndABook(unittest.TestCase):
    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.root = pathlib.Path(self._dir.name)

    def test_a_bare_story_is_missing_all_four(self) -> None:
        found = tools.can_convert_to_epub(placed(self.root, authordoc.storydoc.cells.ChapterCell("One")))
        self.assertEqual(found.missing_cells, [authordoc.storydoc.cells.TITLE_PAGE, authordoc.storydoc.cells.TABLE_OF_CONTENTS, authordoc.storydoc.cells.BLURB, authordoc.storydoc.cells.ABOUT])
        self.assertFalse(found.ready_to_export)

    def test_a_section_after_the_story_is_not_missing(self) -> None:
        found = tools.can_convert_to_epub(
            placed(self.root, authordoc.storydoc.cells.ChapterCell("One"), filled_title_page())
        )
        self.assertEqual(found.missing_cells, [authordoc.storydoc.cells.TABLE_OF_CONTENTS, authordoc.storydoc.cells.BLURB, authordoc.storydoc.cells.ABOUT])

    def test_a_document_written_back_to_front_is_ready(self) -> None:
        found = tools.can_convert_to_epub(
            placed(
                self.root,
                authordoc.storydoc.cells.AboutCell(authors_bio="I live by the sea."),
                authordoc.storydoc.cells.BlurbCell(blurb_text="A lantern, and a stair."),
                authordoc.storydoc.cells.TableOfContentsCell(),
                filled_title_page(),
                authordoc.storydoc.cells.ChapterCell("One"),
            )
        )
        self.assertTrue(found.ready_to_export)

    def test_everything_present_and_one_of_them_empty_is_not_ready(self) -> None:
        found = tools.can_convert_to_epub(
            placed(
                self.root,
                filled_title_page(),
                authordoc.storydoc.cells.TableOfContentsCell(),
                authordoc.storydoc.cells.BlurbCell(),  # written in, never filled
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.AboutCell(authors_bio="I live by the sea."),
            )
        )
        self.assertEqual(found.missing_cells, [])
        self.assertFalse(found.ready_to_export)

    def test_a_document_with_everything_written_is_ready(self) -> None:
        found = tools.can_convert_to_epub(
            placed(
                self.root,
                filled_title_page(),
                authordoc.storydoc.cells.TableOfContentsCell(),
                authordoc.storydoc.cells.BlurbCell(blurb_text="A lantern, and a stair."),
                authordoc.storydoc.cells.ChapterCell("One"),
                authordoc.storydoc.cells.AboutCell(authors_bio="I live by the sea."),
            )
        )
        self.assertTrue(found.ready_to_export)


if __name__ == "__main__":
    unittest.main()
