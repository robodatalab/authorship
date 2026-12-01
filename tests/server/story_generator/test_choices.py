import unittest
import collections.abc
from unittest import mock

from authordoc import cells, storydoc
from authordoc.iterators import story_words_iterator
import cortexgrid_infer
from server.story_generator import stages
from server.story_generator.stages import choices


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


class ChoicesRun(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        # The story's words: the meeting, "Dax(0) ... close.(9)", which both plots
        # leave, then "Varn(10) ... cup.(16)" and "Dax(17) ... them.(22)", where
        # each of them ends.
        varn = cells.PlotCell(
            "Motherhood",
            [
                cells.PlotNode("e1", cells.StoryWordRange(0, 9), "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("e2", cells.StoryWordRange(10, 16), "2", "r1", [], "Varn shares her water with her son."),
            ],
            [cells.PlotEdge("x1", "e1", "e2")],
            "",
            False,
            None,
            "p1",
        )
        dax = cells.PlotCell(
            "Brutal father",
            [
                cells.PlotNode("f1", cells.StoryWordRange(0, 9), "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("f2", cells.StoryWordRange(17, 22), "2.5", "b1", [], "Dax drinks in front of the thirsty."),
            ],
            [cells.PlotEdge("x2", "f1", "f2")],
            "",
            False,
            None,
            "p2",
        )
        self.document = storydoc.Document.from_cells(
            [
                cells.PlaceCell("mars, the base", "", False, None, "b1"),
                cells.PlaceCell("mars, Varn's room", "", False, None, "r1"),
                varn,
                dax,
                cells.MarkdownCell("Dax took the water while Varn held her son close.", False, None, "s1"),
                cells.MarkdownCell("Varn gave her son the last cup.", False, None, "s2"),
                cells.MarkdownCell("Dax drank in front of them.", False, None, "s3"),
            ]
        )
        self.model = mock.Mock()
        self.deployment = mock.Mock()
        self.deployment.client_async.return_value = self.model
        self.model.complete.return_value = streamed("1. Varn followed the water to her room.\n2. Dax raised his cup to the crowd.")

    async def test_ends_the_scene_with_a_choice_for_every_edge_leaving_it(self) -> None:
        (where_they_meet,) = stages.Choices(self.deployment).run(self.document)

        with_the_choices = await where_they_meet(self.document)

        meeting = with_the_choices.cell_with_id("s1")
        self.assertEqual(
            meeting.source,
            "Dax took the water while Varn held her son close.\n\n"
            "1. Varn followed the water to her room.\n"
            "2. Dax raised his cup to the crowd.",
        )

    async def test_every_event_keeps_pointing_at_its_scene_once_the_choices_are_written(self) -> None:
        (where_they_meet,) = stages.Choices(self.deployment).run(self.document)

        with_the_choices = await where_they_meet(self.document)

        story_words = story_words_iterator.StoryWordsIterator(with_the_choices)
        varn, dax = with_the_choices.plots()
        meeting_of_varn, varns_room = varn.nodes
        meeting_of_dax, dax_drinks = dax.nodes
        self.assertEqual(story_words.text(meeting_of_varn.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(meeting_of_dax.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(varns_room.story_word_range), "Varn gave her son the last cup.")
        self.assertEqual(story_words.text(dax_drinks.story_word_range), "Dax drank in front of them.")

    async def test_asks_for_the_choices_of_a_scene_at_once(self) -> None:
        (where_they_meet,) = stages.Choices(self.deployment).run(self.document)

        await where_they_meet(self.document)

        self.model.complete.assert_called_once_with(
            [
                {"role": "system", "content": choices.CHOICES_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": "The scene:\nDax took the water while Varn held her son close.\n\n"
                    "What could happen next:\n"
                    "1. mars, Varn's room: Varn shares her water with her son.\n"
                    "Varn gave her son the last cup.\n\n"
                    "2. mars, the base: Dax drinks in front of the thirsty.\n"
                    "Dax drank in front of them.",
                },
            ],
        )
