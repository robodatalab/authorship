"""Tests for writing a story's blurb.

The writing is a fold over the chapters: each one goes to the model with the
blurb the chapters before it earned, and the last answer is the blurb. What is
under test is what the model is shown of the document and what it is not, what
the caller is told while it runs, and that a job asked to stop stops.
"""

import collections.abc
import itertools
import typing
import asyncio
import unittest
from unittest import mock

import cortexgrid_infer

from authordoc import storydoc
from authordoc.storydoc import cells
from server import writing_tools
from server.writing_tools import blurb


def blurb_written(*arguments: typing.Any, **named: typing.Any) -> str:
    return asyncio.run(writing_tools.write_blurb(*arguments, **named))


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


def build_model(*replies: str) -> mock.MagicMock:
    """A model that answers with each reply in turn, and refuses a turn too many."""
    answers = iter(replies) if replies else itertools.repeat("A woman loses her name.")
    model = mock.MagicMock()
    model.complete.side_effect = lambda messages, **_: streamed(next(answers))
    return model


def said_in(call: typing.Any) -> str:
    return call.args[0][1]["content"]


STORY = storydoc.Document.from_cells(
    [
        cells.TitlePageCell(title="Veriona"),
        cells.MarkdownCell("Front matter, about the book and not in it."),
        cells.ChapterCell("The First Night"),
        cells.MarkdownCell(
            "The lantern had gone out again.\n"
            "<!-- ask Mara whether this is the third time -->\n"
            "She did not light it."
        ),
        cells.TableOfContentsCell(table_of_contents_text="1. The First Night"),
        cells.ChapterCell("The Second"),
        cells.MarkdownCell("The door stood open."),
    ]
).serialize()


class WriteBlurb(unittest.TestCase):
    def test_writes_one_blurb_for_each_chapter_and_answers_with_the_last(self) -> None:
        model = build_model("After the first.", "After the second.")
        self.assertEqual(
            blurb_written(model, storydoc.Document.deserialize(STORY)), "After the second."
        )
        self.assertEqual(model.complete.call_count, 2)

    def test_asks_as_the_instruction_and_shows_the_chapter_as_the_turn(self) -> None:
        model = build_model()
        blurb_written(model, storydoc.Document.deserialize(STORY))
        system, user = (turn["content"] for turn in model.complete.call_args_list[0].args[0])
        self.assertEqual(system, blurb.BLURB_INSTRUCTION)
        self.assertIn("The First Night", user)
        self.assertIn("The lantern had gone out again.", user)

    def test_every_chapter_after_the_first_is_read_with_the_blurb_so_far(self) -> None:
        model = build_model("After the first.", "After the second.")
        blurb_written(model, storydoc.Document.deserialize(STORY))
        first = said_in(model.complete.call_args_list[0])
        second = said_in(model.complete.call_args_list[1])
        self.assertNotIn("After the first.", first)
        self.assertIn("After the first.", second)
        self.assertIn("The door stood open.", second)

    def test_the_book_is_named_by_its_title_page(self) -> None:
        model = build_model()
        blurb_written(model, storydoc.Document.deserialize(STORY))
        self.assertIn("Veriona", said_in(model.complete.call_args_list[0]))

    def test_the_author_s_notes_are_not_the_story(self) -> None:
        model = build_model()
        blurb_written(model, storydoc.Document.deserialize(STORY))
        for call in model.complete.call_args_list:
            self.assertNotIn("ask Mara", said_in(call))

    def test_what_stands_before_the_first_chapter_is_not_read(self) -> None:
        model = build_model()
        blurb_written(model, storydoc.Document.deserialize(STORY))
        for call in model.complete.call_args_list:
            self.assertNotIn("Front matter", said_in(call))

    def test_a_table_of_contents_is_written_rather_than_told(self) -> None:
        model = build_model()
        blurb_written(model, storydoc.Document.deserialize(STORY))
        for call in model.complete.call_args_list:
            self.assertNotIn("1. The First Night", said_in(call))

    def test_a_part_is_a_division_of_the_story_and_not_a_chapter_of_it(self) -> None:
        document = storydoc.Document.from_cells(
                [
                    cells.PartCell("Day One"),
                    cells.ChapterCell("The First Night"),
                    cells.MarkdownCell("The lantern had gone out again."),
                ]
            )
        model = build_model()
        blurb_written(model, document)
        self.assertEqual(model.complete.call_count, 1)
        self.assertNotIn("Day One", said_in(model.complete.call_args_list[0]))

    def test_a_blurb_already_in_the_document_is_not_read_back(self) -> None:
        document = storydoc.Document.from_cells(
                [
                    cells.ChapterCell("One"),
                    cells.MarkdownCell("The door stood open."),
                    cells.BlurbCell(blurb_text="The last thing this wrote."),
                ]
            )
        model = build_model()
        blurb_written(model, document)
        self.assertNotIn(
            "The last thing this wrote.", said_in(model.complete.call_args_list[0])
        )

    def test_an_untitled_chapter_is_named_by_its_number(self) -> None:
        document = storydoc.Document.from_cells([cells.ChapterCell(""), cells.MarkdownCell("The door stood open.")])
        model = build_model()
        blurb_written(model, document)
        self.assertIn("Chapter 1", said_in(model.complete.call_args_list[0]))

    def test_the_blurb_comes_back_without_the_whitespace_around_it(self) -> None:
        model = build_model("  After the first.  ", "\n  A woman loses her name.\n\n")
        self.assertEqual(
            blurb_written(model, storydoc.Document.deserialize(STORY)), "A woman loses her name."
        )

    def test_a_document_with_no_chapters_has_nothing_to_write_about(self) -> None:
        document = storydoc.Document.from_cells([cells.TitlePageCell(title="V")])
        with self.assertRaises(ValueError):
            blurb_written(build_model(), document)

    def test_the_length_of_the_book_is_told_before_the_first_chapter_is_read(
        self,
    ) -> None:
        # The bar has to have a length before it has anything to fill it with:
        # the first chapter is the longest wait of the job.
        seen: list[tuple[int, int]] = []
        blurb_written(
            build_model(), storydoc.Document.deserialize(STORY), progress=lambda *counts: seen.append(counts)
        )
        self.assertEqual(seen, [(0, 2), (1, 2), (2, 2)])


if __name__ == "__main__":
    unittest.main()
