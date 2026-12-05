from __future__ import annotations

from server.publishing.epub_items import epub_item, epub_metadata, epub_stylesheet
from server.publishing import tools


class EpubChapter(epub_item.EpubItem):
    def __init__(self, id: str, idx: int, title: str, body_lines: list[str], language: str) -> None:
        self.id = id
        self.idx = idx
        self.title = title
        self.body_lines = body_lines
        self.language = language

    @classmethod
    def create(cls, idx: int, title: str, metadata: epub_metadata.EpubMetadata) -> EpubChapter:
        chapter = cls(f"chap_{idx:03d}", idx, title, [], metadata.language)
        return chapter

    @property
    def name(self) -> str:
        return self.title or f"Chapter {self.idx + 1}"

    @property
    def filename(self) -> str:
        return tools.page_filename(self.id)

    def export(self, epub_writer: tools.EpubWriter) -> None:
        # A chapter cell carries the name and no prose of its own, so the heading
        # is put back onto the page here.
        name = f"<h{tools.SECTION_TITLE}>{tools.inline_to_xhtml(self.name)}</h{tools.SECTION_TITLE}>"
        written = tools.blocks_to_xhtml(self.body_lines)
        if written:
            body_xhtml = f'<div class="chapter">\n{name}\n{written}\n</div>'
        else:
            body_xhtml = f'<div class="{epub_stylesheet.ALONE_ON_THE_PAGE}">\n{name}\n</div>'
        epub_writer.write_page(self.id, self.name, self.language, body_xhtml)
