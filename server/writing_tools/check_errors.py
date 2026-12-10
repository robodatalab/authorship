"""Everything wrong with a passage: the rules first, then the model."""

from __future__ import annotations

import asyncio
import dataclasses

import pathlib
import typing

import cortexgrid
import cortexgrid_infer

from server import jobs
from authordoc.iterators import story_lines_iterator
from authordoc import storydoc
from authordoc.storydoc import parser
from server.writing_tools import grammar_check, prose_check


def _check_target(path: pathlib.Path, selection: tuple[int, int] | None) -> str:
    where = "all" if selection is None else f"{selection[0]}-{selection[1]}"
    return f"{path}#{where}"


@dataclasses.dataclass(frozen=True)
class _CellTextInDocument:
    cell_id: str
    text: str
    first_line: int
    last_line: int

    def covers(self, line: int) -> bool:
        return self.first_line <= line <= self.last_line

    def offset_of(self, line: int, character: int) -> int:
        text_lines = self.text.splitlines()
        lines_above = text_lines[: line - self.first_line]
        characters_above = sum(len(line_above) + 1 for line_above in lines_above)
        offset = characters_above + character
        return offset


def _cell_texts_in(document: storydoc.Document) -> list[_CellTextInDocument]:
    first_text_lines: list[int | None] = []
    for index, line in enumerate(document.lines):
        if parser.MARKER.match(line):
            first_text_lines.append(None)
        elif line != "" and first_text_lines and first_text_lines[-1] is None:
            first_text_lines[-1] = index

    cell_texts: list[_CellTextInDocument] = []
    for cell, first_line in zip(document.cells, first_text_lines):
        if first_line is None:
            continue
        serialized_cell = cell.serialize()
        text = parser.deserialize_source(serialized_cell)
        text_lines = text.splitlines()
        last_line = first_line + len(text_lines) - 1
        cell_text = _CellTextInDocument(cell.unique_id, text, first_line, last_line)
        cell_texts.append(cell_text)
    return cell_texts


def _errors_of(
    cell_texts: list[_CellTextInDocument], finding: prose_check.Finding
) -> list[dict[str, typing.Any]]:
    errors = []
    for at, end in [(finding.at, finding.end), *finding.related]:
        cell_texts_covering_both = [
            cell_text for cell_text in cell_texts if cell_text.covers(at.line) and cell_text.covers(end.line)
        ]
        if not cell_texts_covering_both:
            continue
        cell_text = cell_texts_covering_both[0]
        start_offset = cell_text.offset_of(at.line, at.character)
        end_offset = cell_text.offset_of(end.line, end.character)
        correct_version = finding.replacements[0] if finding.replacements else ""
        fix_prose_command = {
            "title": "Fix It",
            "message": {
                "type": "fixProse",
                "cellId": cell_text.cell_id,
                "startCharacterOffsetInCell": start_offset,
                "endCharacterOffsetInCell": end_offset,
                "correctVersion": correct_version,
            },
        }
        errors.append(
            {
                "cellId": cell_text.cell_id,
                "startCharacterOffsetInCell": start_offset,
                "endCharacterOffsetInCell": end_offset,
                "wordsInTheCell": cell_text.text[start_offset:end_offset],
                "isVisible": True,
                "payload": {
                    "title": "style" if finding.kind == "style" else "grammar",
                    "description": finding.detail,
                    "command": fix_prose_command if correct_version else None,
                },
            }
        )
    return errors


class CheckErrorsJob(jobs.Job):
    """The rules and then the grammar model, over the same passage.

    The rules are a hundred times faster than the model, so what they found is
    published the moment they are done rather than waiting on it: an author
    polling this job is drawing marks while the model is still reading.
    """

    kind = "check errors"

    def __init__(
        self,
        deployment: cortexgrid.Deployment[cortexgrid_infer.RewritingModel],
        path: pathlib.Path,
        story: str,
        selection: tuple[int, int] | None,
    ) -> None:
        super().__init__(_check_target(path, selection))
        self._deployment = deployment
        self._path = path
        self._story = story
        self._selection = selection
        self.findings: list[dict[str, typing.Any]] = []

    async def execute(self) -> None:
        model = self._deployment.client_async()
        document = storydoc.Document.deserialize(self._story, self._path)
        start, end = self._selection or (0, len(document.lines) - 1)
        story_lines = story_lines_iterator.StoryLinesIterator(document)
        all_story_lines = list(story_lines)
        crutches = (
            prose_check.crutch_lemmas(all_story_lines)
            if self._selection is None
            else frozenset()
        )
        passage = [(index, line) for index, line in all_story_lines if start <= index <= end]
        cell_texts = _cell_texts_in(document)
        by_the_rules = [
            error
            for finding in await asyncio.to_thread(prose_check.check, passage, crutches)
            for error in _errors_of(cell_texts, finding)
        ]
        self.findings = by_the_rules
        serialized_document = document.serialize()
        names_to_protect = grammar_check.names_in(serialized_document)
        self.findings = by_the_rules + [
            error
            for finding in await grammar_check.check(model, passage, names_to_protect)
            for error in _errors_of(cell_texts, finding)
        ]

    def snapshot(self) -> dict[str, typing.Any]:
        return {"findings": self.findings}
