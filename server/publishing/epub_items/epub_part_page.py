from __future__ import annotations

from server.publishing.epub_items import epub_item, epub_metadata, epub_stylesheet
from server.publishing import tools


class EpubPartPage(epub_item.EpubItem):
    def __init__(self, id: str, idx: int, title: str, language: str) -> None:
        self.id = id
        self.idx = idx
        self.title = title
        self.language = language

    @classmethod
    def create(cls, idx: int, title: str, metadata: epub_metadata.EpubMetadata) -> EpubPartPage:
        part_page = cls("part", idx, title, metadata.language)
        return part_page

    @property
    def name(self) -> str:
        return self.title or f"Part {self.idx + 1}"

    @property
    def filename(self) -> str:
        return tools.page_filename(self.id)

    def export(self, epub_writer: tools.EpubWriter) -> None:
        part_name = tools.inline_to_xhtml(self.name)
        body_xhtml = f'<div class="{epub_stylesheet.ALONE_ON_THE_PAGE}">\n<h1>{part_name}</h1>\n</div>'
        epub_writer.write_page(self.id, self.name, self.language, body_xhtml)
