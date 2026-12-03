from __future__ import annotations

import html
import uuid
import datetime

from authordoc import storydoc
from authordoc.storydoc import cells

from server.publishing.epub_items import epub_item
from server.publishing import tools

DEFAULT_LANGUAGE = "en"


class EpubMetadata(epub_item.EpubItem):
    def __init__(
        self,
        title: str,
        subtitle: str,
        author: str,
        publisher: str,
        date: str,
        version: str,
        isbn: str,
        cover_designer: str,
        language: str,
        book_id: uuid.UUID,
    ) -> None:
        self.title = title
        self.subtitle = subtitle
        self.author = author
        self.publisher = publisher
        self.date = date
        self.version = version
        self.isbn = isbn
        self.cover_designer = cover_designer
        self.language = language
        self.book_id = book_id

    @classmethod
    def create(cls, document: storydoc.Document) -> 'EpubMetadata':
        title_pages = [cell for cell in document.cells if isinstance(cell, cells.TitlePageCell)]
        title_page = title_pages[0] if title_pages else cells.TitlePageCell()
        book_id = uuid.uuid4()
        metadata = cls(
            title=title_page.title or "Anonymous",
            subtitle=title_page.subtitle,
            author=title_page.author,
            publisher=title_page.publisher,
            date=title_page.date,
            version=title_page.version,
            isbn=title_page.isbn,
            cover_designer=title_page.cover_designer,
            language=title_page.language or DEFAULT_LANGUAGE,
            book_id=book_id,
        )
        return metadata

    def export(self, epub_writer: tools.EpubWriter) -> None:
        title = html.escape(self.title)
        language = html.escape(self.language)
        modified = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        epub_writer.add_metadata_element(
            f'<dc:identifier id="book-id">urn:uuid:{self.book_id}</dc:identifier>'
        )
        epub_writer.add_metadata_element(f"<dc:title>{title}</dc:title>")
        epub_writer.add_metadata_element(f"<dc:language>{language}</dc:language>")
        if self.author:
            author = html.escape(self.author)
            epub_writer.add_metadata_element(f"<dc:creator>{author}</dc:creator>")
        if self.publisher:
            publisher = html.escape(self.publisher)
            epub_writer.add_metadata_element(f"<dc:publisher>{publisher}</dc:publisher>")
        if self.date:
            date = html.escape(self.date)
            epub_writer.add_metadata_element(f"<dc:date>{date}</dc:date>")
        if self.isbn:
            isbn = html.escape(self.isbn)
            epub_writer.add_metadata_element(
                f'<dc:identifier id="isbn">urn:isbn:{isbn}</dc:identifier>'
            )
        epub_writer.add_metadata_element(f'<meta property="dcterms:modified">{modified}</meta>')
