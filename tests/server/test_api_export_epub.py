import pathlib
import tempfile
import unittest
import zipfile

import fastapi.testclient

from server import api
from authordoc import storydoc
from authordoc.storydoc import cells


class ExportEpub(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.document = pathlib.Path(self._dir.name) / f"story{storydoc.EXTENSION}"
        storydoc.Document.from_cells(
            [
                cells.TitlePageCell(title="Book"),
                cells.ChapterCell("One"),
                cells.MarkdownCell("prose"),
            ],
            self.document,
        ).save()

    def _ready(self) -> None:
        """Write the document out with every section a book needs filled in."""
        (pathlib.Path(self._dir.name) / "art.png").write_bytes(b"png")
        storydoc.Document.from_cells(
            [
                cells.ImageCell("art.png"),
                cells.TitlePageCell(title="Book", subtitle="A Story", author="A. Writer", publisher="A Press", date="2026-09-02"),
                cells.TableOfContentsCell(),
                cells.BlurbCell(blurb_text="A lantern, and a stair."),
                cells.ChapterCell("One"),
                cells.MarkdownCell("prose"),
                cells.AboutCell(authors_bio="I live by the sea."),
            ],
            self.document,
        ).save()

    def test_writes_the_epub_beside_the_document(self) -> None:
        self._ready()
        client = fastapi.testclient.TestClient(api.app)
        response = client.post(
            "/export/epub",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["ready_to_export"])

        written = pathlib.Path(response.json()["path"])
        self.assertEqual(written, self.document.with_suffix(".epub"))
        self.assertTrue(written.exists())
        self.assertTrue(zipfile.is_zipfile(written))

    def test_a_document_that_is_not_ready_is_not_bound(self) -> None:
        # The document written in setUp has a title page and nothing else: no
        # blurb, no author page, and a title page with one field on it.
        client = fastapi.testclient.TestClient(api.app)
        response = client.post(
            "/export/epub",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        self.assertEqual(response.status_code, 200)

        said = response.json()
        self.assertFalse(said["ready_to_export"])
        self.assertIsNone(said["path"])
        self.assertFalse(self.document.with_suffix(".epub").exists())

    def test_it_says_what_is_missing_rather_than_only_refusing(self) -> None:
        client = fastapi.testclient.TestClient(api.app)
        said = client.post(
            "/export/epub",
            json={"path": str(self.document), "text": self.document.read_text()},
        ).json()
        self.assertEqual(
            said["missing_cells"], [cells.TABLE_OF_CONTENTS, cells.BLURB, cells.ABOUT]
        )
        missing_cell_content = {item["kind"]: item["needs"] for item in said["missing_cell_content"]}
        # The title page is there, in place, and still not filled in — which is
        # the fault a document can have while looking complete.
        self.assertEqual(
            missing_cell_content[cells.TITLE_PAGE],
            ["subtitle", "author", "publisher", "date"],
        )

    def test_force_binds_a_book_that_is_not_ready(self) -> None:
        client = fastapi.testclient.TestClient(api.app)
        response = client.post(
            "/export/epub",
            json={
                "path": str(self.document),
                "text": self.document.read_text(),
                "force": True,
            },
        )
        self.assertEqual(response.status_code, 200)

        said = response.json()
        self.assertFalse(said["ready_to_export"])
        written = pathlib.Path(said["path"])
        self.assertTrue(written.exists())
        self.assertTrue(zipfile.is_zipfile(written))


if __name__ == "__main__":
    unittest.main()
