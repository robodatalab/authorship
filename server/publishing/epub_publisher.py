"""Exporter of Documents to epub format"""

from __future__ import annotations

import zipfile
import pathlib

from authordoc import storydoc

from server.publishing import document_to_epub_content_converter, tools


def build_epub(document: storydoc.Document, out_path: pathlib.Path) -> None:
    """Write the document as an EPUB, dressed in what the document says about it."""
    items_in_export_order = document_to_epub_content_converter.convert_document_to_epub(document)
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as epub_file:
        epub_writer = tools.EpubWriter(epub_file)
        for item in items_in_export_order:
            item.export(epub_writer)
        epub_writer.write_package_document()
