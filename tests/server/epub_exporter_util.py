from authordoc import storydoc

from server.publishing import document_to_epub_content_converter, epub_items


def chapters_of(document: storydoc.Document) -> list[epub_items.EpubChapter]:
    """A chapter per chapter cell, carrying the prose written under it."""
    items_in_export_order = document_to_epub_content_converter.convert_document_to_epub(document)
    return [item for item in items_in_export_order if isinstance(item, epub_items.EpubChapter)]
