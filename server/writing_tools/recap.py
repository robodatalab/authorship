"""Writing the story so far — what a reader needs before they open this volume."""

from __future__ import annotations

import re
import collections.abc
import pathlib
import typing

import cortexgrid_infer

from authordoc.iterators import chapters_iterator
from authordoc import storydoc


SUMMARY_TOKENS = 300
SUMMARY_INSTRUCTION = """
Summarize the provided story, focusing on the main characters and events that took place. 
You are given two parts:
- the summary of the previous parts surrounded by <summary_so_far> tokens
- the new part of a manuscript to add to the summary, surrounded by <new_part> tokens

Return the summary that combines the overall text, without adding any tokens.
"""


async def write_recap(
    model: cortexgrid_infer.CompletingModel,
    documents: list[storydoc.Document],
    progress: collections.abc.Callable[[int, int], None] = lambda read, chapters: None,
) -> str:
    chapters = [
        chapter_lines.text()
        for document in documents
        for _, chapter_lines in chapters_iterator.ChaptersIterator(document)
    ]
    if not chapters:
        raise ValueError("There is no story in those documents to summarise.")

    running_summary = ""
    progress(0, len(chapters))
    for read, prose in enumerate(chapters, start=1):
        to_summarize = f"<summary_so_far>\n{running_summary}\n</sumary_so_far><new_part>\n{prose}\n</new_part>"

        new_running_summary = "".join(
            [
                chunk.content
                async for chunk in model.complete(
                    [
                        {"role": "system", "content": SUMMARY_INSTRUCTION},
                        {"role": "user", "content": to_summarize},
                    ],
                    max_new_tokens=SUMMARY_TOKENS,
                    temperature=0.0,
                )
            ]
        ).strip()
        running_summary = new_running_summary
        progress(read, len(chapters))

    return running_summary.strip()


_DIGITS = re.compile(r"(\d+)")


def _digits_as_numbers(named: str) -> list[typing.Any]:
    return [
        int(piece) if index % 2 else piece
        for index, piece in enumerate(_DIGITS.split(named))
    ]


def volumes_in_reading_order(beside: pathlib.Path, named: list[str]) -> list[pathlib.Path]:
    return [beside / name for name in sorted(set(named), key=_digits_as_numbers)]
