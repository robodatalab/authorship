from __future__ import annotations

import dataclasses

from authordoc import storydoc
import authordoc.cells

OPENING = (authordoc.cells.TITLE_PAGE, authordoc.cells.TABLE_OF_CONTENTS, authordoc.cells.BLURB)
CLOSING = (authordoc.cells.ABOUT,)
REQUIRED = OPENING + CLOSING

TITLE_PAGE_FIELDS = ("title", "subtitle", "author", "publisher", "date")

UNNAMED = ("Untitled", "Anonymous")

TEXT = "text"


def find_required_cell_indexes(document_cells: list[authordoc.cells.Cell]) -> dict[str, int]:
    """Where each required section is, by kind."""
    found: dict[str, int] = {}
    for at, cell in enumerate(document_cells):
        if cell.kind in REQUIRED and cell.kind not in found:
            found[cell.kind] = at
    return found


@dataclasses.dataclass(frozen=True)
class MissingContent:
    """A section the book needs that has nothing in it yet."""

    kind: str
    needs: list[str]


def _check_missing_content(cells: list[authordoc.cells.Cell]) -> list[MissingContent]:
    """Which of the four have nothing in them yet."""

    def check_cell(kind: str, cell: authordoc.cells.Cell) -> list[str]:
        if kind == authordoc.cells.TABLE_OF_CONTENTS:
            # Built from the chapters whatever the cell holds, so never a gap.
            return []
        if kind == authordoc.cells.TITLE_PAGE:
            said = {
                "title": "" if cell.title in UNNAMED else cell.title,  # type: ignore[attr-defined]
                "subtitle": cell.subtitle,  # type: ignore[attr-defined]
                "author": cell.author,  # type: ignore[attr-defined]
                "publisher": cell.publisher,  # type: ignore[attr-defined]
                "date": cell.date,  # type: ignore[attr-defined]
                "version": cell.version,  # type: ignore[attr-defined]
            }
            return [name for name in TITLE_PAGE_FIELDS if not said[name].strip()]
        if kind == authordoc.cells.BLURB:
            return [] if cell.source.strip() else [TEXT]
        if kind == authordoc.cells.ABOUT:
            # Every field on it is optional, so somewhere to send the reader is as
            # good as a page about them — but a page with neither is not printed.
            return [] if isinstance(cell, authordoc.cells.AboutCell) and (cell.kdp or cell.website or cell.substack or cell.source.strip()) else [TEXT]
        return []

    found = find_required_cell_indexes(cells)
    missing_content = [
        MissingContent(kind, needs)
        for kind in REQUIRED
        if kind in found
        for needs in [check_cell(kind, cells[found[kind]])]
        if needs
    ]
    return missing_content


@dataclasses.dataclass(frozen=True)
class DocumentToEpubConversionReadiness:
    missing_cells: list[str]
    missing_cell_content: list[MissingContent]

    @property
    def ready_to_export(self) -> bool:
        return not (self.missing_cells or self.missing_cell_content)


def can_convert_to_epub(document: storydoc.Document) -> DocumentToEpubConversionReadiness:
    cells = document.cells
    found = find_required_cell_indexes(cells)
    missing_content = _check_missing_content(cells)
    return DocumentToEpubConversionReadiness(
        missing_cells=[kind for kind in REQUIRED if kind not in found],
        missing_cell_content=missing_content,
    )
