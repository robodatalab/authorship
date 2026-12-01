from __future__ import annotations

import html

from server.publishing.epub_items import epub_image, epub_item, epub_metadata
from server.publishing import tools


class EpubCoverPage(epub_item.EpubItem):
    def __init__(self, id: str, title: str, image_href: str, language: str) -> None:
        self.id = id
        self.title = title
        self.image_href = image_href
        self.language = language

    @classmethod
    def create(cls, image: epub_image.EpubImage, metadata: epub_metadata.EpubMetadata) -> EpubCoverPage:
        cover_page = cls("cover", metadata.title, image.href, metadata.language)
        return cover_page

    def export(self, epub_writer: tools.EpubWriter) -> None:
        alt_text = html.escape(self.title, quote=True)
        body_xhtml = f'<div class="cover"><img src="{self.image_href}" alt="{alt_text}"/></div>'
        epub_writer.write_page(self.id, self.title, self.language, body_xhtml)
