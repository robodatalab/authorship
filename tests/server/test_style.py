import asyncio
import collections.abc
import unittest
from unittest import mock

import cortexgrid_infer

from authordoc import storydoc
from authordoc.storydoc import cells
from server.writing_tools import style

FRONT = "Front matter, about the book and not in it."
FIRST = "The lantern had gone out again."
SECOND = "She did not light it."
THIRD = "The door stood open."

FRONT_FIXED = "Front matter, about the book but not in it."
FIRST_FIXED = "The lantern had gone out yet again."
SECOND_FIXED = "She did not relight it."
THIRD_FIXED = "The door was standing open."

FIXED = (FRONT_FIXED, FIRST_FIXED, SECOND_FIXED, THIRD_FIXED)

FRONT_CELL_ID = "front"
FIRST_CELL_ID = "lantern"
SECOND_CELL_ID = "unlit"
THIRD_CELL_ID = "door"

ALL_FIXED = {
    FRONT_CELL_ID: FRONT_FIXED,
    FIRST_CELL_ID: FIRST_FIXED,
    SECOND_CELL_ID: SECOND_FIXED,
    THIRD_CELL_ID: THIRD_FIXED,
}


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


def build_model(*replies: str) -> mock.MagicMock:
    answers = iter(replies or FIXED)
    model = mock.MagicMock()
    model.complete.side_effect = lambda messages, **_: streamed(next(answers))
    return model


def styled(*arguments: object, **named: object) -> None:
    asyncio.run(style.fix_style(*arguments, **named))


def markdown(source: str, cell_id: str) -> storydoc.Cell:
    return cells.MarkdownCell(unique_id=cell_id, markdown_text=source)


STORY = storydoc.Document.from_cells(
    [
        cells.TitlePageCell(title="Veriona"),
        markdown(FRONT, FRONT_CELL_ID),
        cells.ChapterCell("The First Night"),
        markdown(FIRST, FIRST_CELL_ID),
        markdown(SECOND, SECOND_CELL_ID),
        cells.NoteCell(note_text="Ask Mara whether this is the third time."),
        cells.TableOfContentsCell(table_of_contents_text="1. The First Night"),
        cells.ChapterCell("The Second"),
        markdown(THIRD, THIRD_CELL_ID),
    ]
).serialize()


def collect(model: mock.MagicMock) -> dict[str, str]:
    revised: dict[str, str] = {}
    styled(
        model,
        storydoc.Document.deserialize(STORY),
        revised=lambda cell_id, source: revised.update({cell_id: source}),
    )
    return revised


def left_alone_by(model: mock.MagicMock) -> list[tuple[str, str]]:
    told: list[tuple[str, str]] = []
    styled(
        model,
        storydoc.Document.deserialize(STORY),
        left_alone=lambda opening, why: told.append((opening, why)),
    )
    return told


class FixStyle(unittest.TestCase):
    def test_corrects_one_section_at_a_time(self) -> None:
        model = build_model()
        styled(model, storydoc.Document.deserialize(STORY))
        self.assertEqual(model.complete.call_count, 4)

    def test_asks_as_the_instruction_and_names_what_it_wants_in_the_turn(self) -> None:
        model = build_model()
        styled(model, storydoc.Document.deserialize(STORY))
        instruction, said = (
            turn["content"] for turn in model.complete.call_args_list[1].args[0]
        )
        self.assertEqual(instruction, style.STYLE_INSTRUCTION)
        self.assertIn(style.FIX_REQUEST, said)
        self.assertIn(FIRST, said)

    def test_every_section_after_the_first_is_read_with_the_corrected_ones(self) -> None:
        model = build_model()
        styled(model, storydoc.Document.deserialize(STORY))
        first, second, third, _fourth = (
            call.args[0][1]["content"] for call in model.complete.call_args_list
        )
        self.assertNotIn(FRONT_FIXED, first)
        self.assertIn(FRONT_FIXED, second)
        self.assertNotIn(FRONT, second)
        self.assertIn(FIRST_FIXED, third)

    def test_the_notes_and_the_built_sections_are_never_read(self) -> None:
        model = build_model()
        styled(model, storydoc.Document.deserialize(STORY))
        for call in model.complete.call_args_list:
            self.assertNotIn("Ask Mara", call.args[0][1]["content"])
            self.assertNotIn("1. The First Night", call.args[0][1]["content"])

    def test_hands_back_each_corrected_section_against_its_own_cell(self) -> None:
        self.assertEqual(collect(build_model()), ALL_FIXED)

    def test_a_section_that_came_back_unchanged_is_not_handed_back(self) -> None:
        model = build_model(FRONT, FIRST_FIXED, SECOND_FIXED, THIRD_FIXED)
        self.assertEqual(
            collect(model),
            {
                FIRST_CELL_ID: FIRST_FIXED,
                SECOND_CELL_ID: SECOND_FIXED,
                THIRD_CELL_ID: THIRD_FIXED,
            },
        )

    def test_takes_the_answer_out_of_a_code_fence(self) -> None:
        model = build_model(
            f"```markdown\n{FRONT_FIXED}\n```", FIRST_FIXED, SECOND_FIXED, THIRD_FIXED
        )
        self.assertEqual(collect(model), ALL_FIXED)

    def test_gives_the_model_the_token_ceiling_it_cannot_generate_without(self) -> None:
        model = build_model()
        styled(model, storydoc.Document.deserialize(STORY))
        for call in model.complete.call_args_list:
            self.assertGreaterEqual(call.kwargs["max_new_tokens"], style.THINKING_HEADROOM)

    def test_a_section_cut_off_mid_sentence_never_reaches_the_document(self) -> None:
        model = build_model(
            FRONT_FIXED,
            'She reached for the matches and said, "Come closer',
            SECOND_FIXED,
            THIRD_FIXED,
        )
        self.assertEqual(
            collect(model),
            {
                FRONT_CELL_ID: FRONT_FIXED,
                SECOND_CELL_ID: SECOND_FIXED,
                THIRD_CELL_ID: THIRD_FIXED,
            },
        )

    def test_a_section_that_came_back_far_shorter_is_refused(self) -> None:
        model = build_model(FRONT_FIXED, "Dark.", SECOND_FIXED, THIRD_FIXED)
        self.assertNotIn(FIRST_CELL_ID, collect(model))

    def test_a_section_that_came_back_far_longer_is_refused(self) -> None:
        model = build_model(
            FRONT_FIXED, FIRST_FIXED * 12, SECOND_FIXED, THIRD_FIXED
        )
        self.assertNotIn(FIRST_CELL_ID, collect(model))

    def test_a_section_ending_on_a_closing_quote_is_finished(self) -> None:
        ended = 'She did not light it. "Not tonight."'
        model = build_model(FRONT_FIXED, FIRST_FIXED, ended, THIRD_FIXED)
        self.assertEqual(collect(model)[SECOND_CELL_ID], ended)

    def test_a_section_left_alone_is_carried_on_as_the_author_wrote_it(self) -> None:
        model = build_model(
            FRONT_FIXED, "Dark.", SECOND_FIXED, THIRD_FIXED
        )
        styled(model, storydoc.Document.deserialize(STORY))
        third = model.complete.call_args_list[2].args[0][1]["content"]
        self.assertIn(FIRST, third)
        self.assertNotIn("Dark.", third)

    def test_says_how_far_it_has_read_before_it_starts_and_after_each_section(
        self,
    ) -> None:
        seen: list[tuple[int, int]] = []
        styled(
            build_model(), storydoc.Document.deserialize(STORY), progress=lambda *reached: seen.append(reached)
        )
        self.assertEqual(seen, [(0, 4), (1, 4), (2, 4), (3, 4), (4, 4)])

    def test_a_failure_that_is_not_about_the_section_ends_the_pass(self) -> None:
        model = build_model()
        model.complete.side_effect = RuntimeError("the model is not serving")
        with self.assertRaises(RuntimeError):
            styled(model, storydoc.Document.deserialize(STORY))

    def test_says_which_sections_it_left_alone_and_why(self) -> None:
        model = build_model(
            FRONT_FIXED,
            'and she said, "Come closer',
            SECOND_FIXED,
            THIRD_FIXED,
        )
        told = left_alone_by(model)
        self.assertEqual(len(told), 1)
        self.assertEqual(told[0][0], "The lantern had gone out")
        self.assertIn("mid-sentence", told[0][1])

    def test_a_document_with_no_prose_is_refused(self) -> None:
        with self.assertRaises(ValueError):
            styled(build_model(), storydoc.Document.from_cells([cells.ChapterCell("One")]))


if __name__ == "__main__":
    unittest.main()
