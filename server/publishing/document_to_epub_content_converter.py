from __future__ import annotations

import pathlib

from authordoc import story_sections, storydoc
from authordoc.storydoc import cells

from server.publishing import epub_items, tools

EpubSpineItem = (
    epub_items.EpubAboutPage
    | epub_items.EpubChapter
    | epub_items.EpubCopyrightPage
    | epub_items.EpubCoverPage
    | epub_items.EpubDisclaimerPage
    | epub_items.EpubImagePage
    | epub_items.EpubPartPage
    | epub_items.EpubProsePage
    | epub_items.EpubTitlePage
)


def convert_document_to_epub(document: storydoc.Document) -> list[epub_items.EpubItem]:
    """The book the document lays out, in the order of a book.

    Which cells are pages and which are the story is the kind's to say, so a
    chapter called "Disclaimer" is a chapter and a disclaimer standing between
    two chapters is still its own page.
    """
    metadata = epub_items.EpubMetadata.create(document)
    root = document.path.parent if document.path else pathlib.Path()
    binding = _BookBinding(metadata, root)
    cells_in_export_order = cell_export_order_of(document.cells)
    for cell in cells_in_export_order:
        binding.bind(cell)

    _name_apart(binding.documents)
    sections = story_sections.cells_by_section(cells_in_export_order)
    has_contents_page = binding.contents_page_position is not None
    table_of_contents = epub_items.EpubTableOfContents.create(
        sections, binding.page_by_cell_id, has_contents_page, metadata
    )
    package_files: list[epub_items.EpubItem] = [
        epub_items.EpubMimetypeFile(),
        epub_items.EpubContainerFile(),
        metadata,
        epub_items.EpubStylesheet(),
    ]
    if binding.contents_page_position is None:
        items_in_export_order = [*package_files, table_of_contents, *binding.art, *binding.documents]
        return items_in_export_order
    pages_before_contents = binding.documents[: binding.contents_page_position]
    pages_after_contents = binding.documents[binding.contents_page_position :]
    items_in_export_order = [
        *package_files,
        *binding.art,
        *pages_before_contents,
        table_of_contents,
        *pages_after_contents,
    ]
    return items_in_export_order


def cell_export_order_of(document_cells: list[storydoc.Cell]) -> list[storydoc.Cell]:
    found = tools.find_required_cell_indexes(document_cells)
    claimed = set(found.values())
    art = _opening_art(document_cells)
    opening_art = [document_cells[at] for at in sorted(art)]
    opening = [document_cells[found[kind]] for kind in tools.OPENING if kind in found]
    story = [cell for at, cell in enumerate(document_cells) if at not in claimed and at not in art]
    closing = [document_cells[found[kind]] for kind in tools.CLOSING if kind in found]
    cell_export_order = opening_art + opening + story + closing
    return cell_export_order



def _opening_art(document_cells: list[storydoc.Cell]) -> set[int]:
    art: set[int] = set()
    for at, cell in enumerate(document_cells):
        if not isinstance(cell, cells.ImageCell):
            break
        art.add(at)
    return art


class _BookBinding:
    def __init__(self, metadata: epub_items.EpubMetadata, root: pathlib.Path) -> None:
        self.metadata = metadata
        self.root = root
        self.documents: list[EpubSpineItem] = []
        self.contents_page_position: int | None = None
        self.art: list[epub_items.EpubImage] = []
        self.cover: epub_items.EpubImage | None = None
        self.page_by_cell_id: dict[str, epub_items.EpubChapter | epub_items.EpubPartPage] = {}
        self.chapters = 0
        self.parts = 0

    def bind(self, cell: storydoc.Cell) -> None:
        if isinstance(cell, cells.MarkdownCell):
            self._bind_markdown(cell)
        elif isinstance(cell, cells.ChapterCell):
            self._bind_chapter(cell)
        elif isinstance(cell, cells.PartCell):
            self._bind_part(cell)
        elif isinstance(cell, cells.TitlePageCell):
            self._bind_title_page(cell)
        elif isinstance(cell, cells.ImageCell):
            self._bind_image(cell)
        elif isinstance(cell, cells.TableOfContentsCell):
            self._bind_table_of_contents(cell)
        elif isinstance(cell, cells.DisclaimerCell):
            self._bind_disclaimer(cell)
        elif isinstance(cell, cells.AboutCell):
            self._bind_about(cell)
        elif isinstance(cell, cells.UnknownCell):
            self._bind_unknown(cell)
        # A cell whose text is neither a page of the book nor part of one: built from the
        # document, or kept beside it and published nowhere.

    def _bind_markdown(self, cell: cells.MarkdownCell) -> None:
        if cell.markdown_text:
            _add_lines(self.documents, cell.markdown_text.splitlines(), self.metadata)

    def _bind_chapter(self, cell: cells.ChapterCell) -> None:
        chapter = epub_items.EpubChapter.create(self.chapters, cell.title, self.metadata)
        self.documents.append(chapter)
        self.page_by_cell_id[cell.unique_id] = chapter
        self.chapters += 1

    def _bind_part(self, cell: cells.PartCell) -> None:
        part = epub_items.EpubPartPage.create(self.parts, cell.title, self.metadata)
        self.documents.append(part)
        self.page_by_cell_id[cell.unique_id] = part
        self.parts += 1

    def _bind_title_page(self, cell: cells.TitlePageCell) -> None:
        title_page = epub_items.EpubTitlePage.create(self.metadata)
        copyright_page = epub_items.EpubCopyrightPage.create(self.metadata)
        self.documents.append(title_page)
        self.documents.append(copyright_page)

    def _bind_image(self, cell: cells.ImageCell) -> None:
        source = _art_file(self.root, cell.src)
        if source is None:
            return
        image_id = f"art_{len(self.art):03d}"
        if cell.full_page and self.cover is None and self.chapters == 0:
            cover = epub_items.EpubImage(image_id, source, is_cover=True)
            self.art.append(cover)
            self.cover = cover
            cover_page = epub_items.EpubCoverPage.create(cover, self.metadata)
            self.documents.append(cover_page)
            return
        picture = epub_items.EpubImage(image_id, source)
        self.art.append(picture)
        if not cell.full_page:
            _add_lines(self.documents, [f"![]({picture.href})"], self.metadata)
        else:
            image_page = epub_items.EpubImagePage.create(picture, self.metadata)
            self.documents.append(image_page)

    def _bind_table_of_contents(self, cell: cells.TableOfContentsCell) -> None:
        # Built here rather than taken from the cell: on the page a table of
        # contents is a list of names, in a book it is a list of links.
        if self.contents_page_position is None:
            self.contents_page_position = len(self.documents)

    def _bind_disclaimer(self, cell: cells.DisclaimerCell) -> None:
        if not cell.disclaimer_text.strip():
            return
        disclaimer_page = epub_items.EpubDisclaimerPage.create(cell.title, cell.disclaimer_text, self.metadata)
        self.documents.append(disclaimer_page)

    def _bind_about(self, cell: cells.AboutCell) -> None:
        has_links = cell.kdp or cell.website or cell.substack
        if not has_links and not cell.authors_bio.strip():
            return
        portrait = _art_file(self.root, cell.portrait)
        drawn = (
            epub_items.EpubImage(f"art_{len(self.art):03d}", portrait)
            if portrait is not None
            else None
        )
        if drawn:
            self.art.append(drawn)
        about_page = epub_items.EpubAboutPage.create(cell, drawn.href if drawn else "", self.metadata)
        self.documents.append(about_page)

    def _bind_unknown(self, cell: cells.UnknownCell) -> None:
        if cell.body_text:
            _add_lines(self.documents, cell.body_text.splitlines(), self.metadata)


def _add_lines(
    documents: list[EpubSpineItem], lines: list[str], metadata: epub_items.EpubMetadata
) -> None:
    if documents and isinstance(documents[-1], epub_items.EpubChapter):
        documents[-1].body_lines.extend(lines)
        return
    prose_pages = sum(1 for item in documents if isinstance(item, epub_items.EpubProsePage))
    prose_page = epub_items.EpubProsePage.create(prose_pages, lines, metadata)
    documents.append(prose_page)


def _art_file(root: pathlib.Path, src: str) -> pathlib.Path | None:
    """The image a cell points at, if it is really there.

    A cell naming art nobody has drawn yet is not printed, and that is the one
    case where a book goes out short of a picture rather than not at all.
    """
    return root / src if src and (root / src).is_file() else None


def _name_apart(documents: list[EpubSpineItem]) -> None:
    # Nothing stops an author from adding a second disclaimer, and two manifest
    # items under one id is a book no reader will open.
    seen: dict[str, int] = {}
    for item in documents:
        seen[item.id] = seen.get(item.id, 0) + 1
        if seen[item.id] > 1:
            item.id = f"{item.id}_{seen[item.id]}"
