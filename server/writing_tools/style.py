"""Upgrade the style of the document."""

from __future__ import annotations

import re
import collections.abc
import pathlib
import typing

import cortexgrid
import cortexgrid_infer

from server import jobs
from authordoc.iterators import prose_cells_iterator
from authordoc import storydoc
from authordoc.storydoc import cells

_FENCED = re.compile(r"\A\s*```[a-zA-Z]*\n(?P<body>.*)\n```\s*\Z", re.DOTALL)
THINKING_HEADROOM = 8192
SHORTEST = 0.6
LONGEST = 1.8
_FINISHED = tuple(".!?\u2026\"'\u201d\u2019\u00bb)]}*_`")
CONTEXT_CHARS = 400_000
OPENING_WORDS = 5

STYLE_INSTRUCTION = (
    "You are copy-editing a novel, one section at a time. Fix the grammar and "
    "improve the writing style: clumsy sentences, wrong words, tangled clauses, "
    "repetition, punctuation. Do not rewrite the story. The events, the names, "
    "the dialogue and the author's voice stay as they are, nothing is added and "
    "nothing is cut, and a section comes back about as long as it went in. Keep "
    "the markdown exactly as it is written, and keep every HTML comment exactly "
    "where it stands — those are the author's notes to themselves and are not "
    "yours to touch. Answer with the corrected section and nothing else: no "
    "title, no heading, no explanation, no code fence."
)

FIX_REQUEST = "Fix the writing style and the grammar in the following section."


async def fix_style(
    model: cortexgrid_infer.CompletingModel,
    document: storydoc.Document,
    progress: collections.abc.Callable[[int, int], None] = lambda fixed, sections: None,
    revised: collections.abc.Callable[[str, str], None] = lambda cell_id, source: None,
    left_alone: collections.abc.Callable[[str, str], None] = lambda opening, why: None,
) -> None:
    sections = [cell for cell in prose_cells_iterator.ProseCellsIterator(document) if cell.markdown_text.strip()]
    if not sections:
        raise ValueError("There is no prose there to correct.")

    corrected: list[str] = []
    progress(0, len(sections))
    for fixed, section in enumerate(sections, start=1):
        fix, why = await _corrected(model, corrected, section)
        if why:
            left_alone(_opening(section.markdown_text), why)
        corrected.append(section.markdown_text if fix is None else fix)
        if fix is not None and fix != section.markdown_text:
            revised(section.unique_id, fix)
        progress(fixed, len(sections))


async def _corrected(
    model: cortexgrid_infer.CompletingModel, corrected: list[str], section: cells.MarkdownCell
) -> tuple[str | None, str]:
    answer = "".join(
        [
            chunk.content
            async for chunk in model.complete(
                [
                    {"role": "system", "content": STYLE_INSTRUCTION},
                    {"role": "user", "content": _reading(corrected, section.markdown_text)},
                ],
                max_new_tokens=len(section.markdown_text) + THINKING_HEADROOM,
                temperature=0.0,
            )
        ]
    )
    fix = _unfenced(answer).strip("\n")
    wrong = _unfinished(fix, section.markdown_text)
    return (None, wrong) if wrong else (fix, "")


def _reading(corrected: list[str], source: str) -> str:
    said: list[str] = []
    carried = _within_budget(corrected)
    if carried:
        said.append(
            "The book as far as it has been corrected, so that the voice, the "
            "tense and the names stay the same:\n"
        )
        said.extend(f"{text}\n" for text in carried)
        said.append("---\n")
    said.append(FIX_REQUEST)
    said.append(f"\n{source}")
    return "\n".join(said)


def _within_budget(corrected: list[str]) -> list[str]:
    kept: list[str] = []
    room = CONTEXT_CHARS
    for text in reversed(corrected):
        room -= len(text)
        if room < 0:
            break
        kept.append(text)
    return list(reversed(kept))


def _unfinished(fix: str, source: str) -> str:
    was, now = len(source), len(fix)
    if not was:
        return ""
    if now < SHORTEST * was or now > LONGEST * was:
        return f"it came back {now * 100 // was}% of the length it went in as"
    ended = fix.rstrip()
    if ended and ended[-1] not in _FINISHED:
        return f"it ends mid-sentence, on \u201c{ended[-40:]}\u201d"
    return ""


def _unfenced(answer: str) -> str:
    fenced = _FENCED.match(answer)
    return fenced.group("body") if fenced else answer


def _opening(source: str) -> str:
    return " ".join(source.split()[:OPENING_WORDS])


class StyleFixJob(jobs.Job):
    kind = "style fix"

    def __init__(self, deployment: cortexgrid.Deployment[cortexgrid_infer.CompletingModel], path: pathlib.Path, story: str) -> None:
        super().__init__(str(path))
        self._deployment = deployment
        self._path = path
        self._story = story
        self.sections: list[dict[str, typing.Any]] = []
        self.fixed = 0
        self.to_fix = 0
        self.left_alone: list[dict[str, str]] = []

    async def execute(self) -> None:
        model = self._deployment.client_async()
        document = storydoc.Document.deserialize(self._story, self._path)
        await fix_style(
            model,
            document,
            self._reached,
            self._revised,
            self._left_alone,
        )

    def snapshot(self) -> dict[str, typing.Any]:
        left_alone = list(self.left_alone)
        sections = list(self.sections)
        return {
            "leftAlone": left_alone,
            "sections": sections,
            "progress": {"fixed": self.fixed, "sections": self.to_fix},
        }

    def _reached(self, fixed: int, sections: int) -> None:
        self.fixed, self.to_fix = fixed, sections

    def _revised(self, cell_id: str, source: str) -> None:
        self.sections.append({"cellId": cell_id, "source": source})

    def _left_alone(self, opening: str, why: str) -> None:
        self.left_alone.append({"opening": opening, "why": why})
