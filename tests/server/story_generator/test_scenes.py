import unittest
import collections.abc
from unittest import mock

from authordoc import cells, storydoc
from authordoc.iterators import story_words_iterator
import cortexgrid_infer
from server.story_generator import stages
from server.story_generator.stages import scenes


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


class ScenesRun(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        varn = cells.PlotCell(
            "Motherhood",
            [
                cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("e2", None, "2", "r1", [], "Varn shares her water with her son."),
            ],
            [],
            "",
            False,
            None,
            "p1",
        )
        dax = cells.PlotCell(
            "Brutal father",
            [
                cells.PlotNode("f1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("f2", None, "2.5", "b1", [], "Dax drinks in front of the thirsty."),
            ],
            [],
            "",
            False,
            None,
            "p2",
        )
        the_base = cells.PlaceCell("mars, the base", "", False, None, "b1")
        varns_room = cells.PlaceCell("mars, Varn's room", "", False, None, "r1")
        self.document = storydoc.Document.from_cells([the_base, varns_room, varn, dax])
        self.model = mock.Mock()
        self.deployment = mock.Mock()
        self.deployment.client_async.return_value = self.model
        self.model.complete.side_effect = [
            streamed("Dax took the water while Varn held her son close."),
            streamed("Varn gave her son the last cup.\n\nHe drank it slowly."),
            streamed("Dax drank in front of them."),
        ]

    async def test_every_event_points_at_the_whole_of_its_scene(self) -> None:
        where_they_meet, in_varns_room, where_dax_drinks = stages.Scenes(self.deployment).run(self.document)
        with_the_meeting = await where_they_meet(self.document)
        with_varns_room = await in_varns_room(with_the_meeting)
        with_every_scene = await where_dax_drinks(with_varns_room)

        story_words = story_words_iterator.StoryWordsIterator(with_every_scene)
        varn, dax = with_every_scene.plots()
        meeting_of_varn, varns_room = varn.nodes
        meeting_of_dax, dax_drinks = dax.nodes
        self.assertEqual(story_words.text(meeting_of_varn.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(meeting_of_dax.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(varns_room.story_word_range), "Varn gave her son the last cup.\n\nHe drank it slowly.")
        self.assertEqual(story_words.text(dax_drinks.story_word_range), "Dax drank in front of them.")

    async def test_every_event_keeps_pointing_at_its_scene_when_a_scene_before_it_grows(self) -> None:
        where_they_meet, in_varns_room, where_dax_drinks = stages.Scenes(self.deployment).run(self.document)
        with_the_meeting = await where_they_meet(self.document)
        with_varns_room = await in_varns_room(with_the_meeting)
        with_every_scene = await where_dax_drinks(with_varns_room)
        *_, meeting, _, _ = with_every_scene.cells

        # As the choices stage grows a scene: the choices it ends with.
        meeting_with_the_choices = meeting.with_source(f"{meeting.source}\n\n1. Varn looked at the door.\n2. Dax looked at the window.")
        grown = with_every_scene.with_cell(meeting_with_the_choices)

        story_words = story_words_iterator.StoryWordsIterator(grown)
        varn, dax = grown.plots()
        meeting_of_varn, varns_room = varn.nodes
        meeting_of_dax, dax_drinks = dax.nodes
        self.assertEqual(story_words.text(meeting_of_varn.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(meeting_of_dax.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(varns_room.story_word_range), "Varn gave her son the last cup.\n\nHe drank it slowly.")
        self.assertEqual(story_words.text(dax_drinks.story_word_range), "Dax drank in front of them.")

    async def test_asks_for_the_scene_once_where_events_intersect(self) -> None:
        where_they_meet, _, _ = stages.Scenes(self.deployment).run(self.document)
        await where_they_meet(self.document)

        self.model.complete.assert_any_call(
            [
                {"role": "system", "content": scenes.SCENE_INSTRUCTIONS},
                {"role": "user", "content": "Where: mars, the base\nWho: no one named\n\nWhat happens:\nDax takes the water from Varn and her son."},
            ],
        )


class SceneStepCall(unittest.IsolatedAsyncioTestCase):
    async def test_a_scene_added_to_a_story_that_has_scenes_leaves_every_reference_on_its_words(self) -> None:
        # The story's words so far: "The(0) ship(1) landed(2) on(3) Mars(4) at(5)
        # dawn.(6)", the scene of the landing, which the concept points into.
        arrival = cells.SalientConceptCell("Arrival", [cells.SalientConceptReference("r1", cells.StoryWordRange(1, 4))], "", False, None, "k1")
        landing = cells.PlotCell(
            "Arrival",
            [cells.PlotNode("g1", cells.StoryWordRange(0, 6), "0", "t1", [], "The ship lands.")],
            [],
            "",
            False,
            None,
            "p0",
        )
        varn = cells.PlotCell(
            "Motherhood",
            [cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son.")],
            [],
            "",
            False,
            None,
            "p1",
        )
        dax = cells.PlotCell(
            "Brutal father",
            [cells.PlotNode("f1", None, "1", "b1", [], "Dax takes the water from Varn and her son.")],
            [],
            "",
            False,
            None,
            "p2",
        )
        the_landing = cells.MarkdownCell("The ship landed on Mars at dawn.", False, None, "s0")
        document = storydoc.Document.from_cells([arrival, landing, varn, dax, the_landing])
        model = mock.Mock()
        model.complete.side_effect = [streamed("Dax took the water while Varn held her son close.")]
        where_they_meet = scenes.SceneStep(
            [
                cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("f1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
            ],
            model,
        )

        with_the_meeting = await where_they_meet(document)

        story_words = story_words_iterator.StoryWordsIterator(with_the_meeting)
        (concept,) = with_the_meeting.salient_concepts()
        (passage,) = concept.references
        landing_plot, varn_plot, dax_plot = with_the_meeting.plots()
        (ship_lands,) = landing_plot.nodes
        (meeting_of_varn,) = varn_plot.nodes
        (meeting_of_dax,) = dax_plot.nodes
        self.assertEqual(story_words.text(passage.story_word_range), "ship landed on Mars")
        self.assertEqual(story_words.text(ship_lands.story_word_range), "The ship landed on Mars at dawn.")
        self.assertEqual(story_words.text(meeting_of_varn.story_word_range), "Dax took the water while Varn held her son close.")
        self.assertEqual(story_words.text(meeting_of_dax.story_word_range), "Dax took the water while Varn held her son close.")


class SceneStepCharacters(unittest.IsolatedAsyncioTestCase):
    async def test_adds_no_character_the_scene_names(self) -> None:
        varn = cells.CharacterCell("Varn", "A captain.", False, None, "v1")
        dax = cells.CharacterCell("Dax", "An officer.", False, None, "x1")
        meeting = cells.PlotNode("e1", None, "1", "", ["v1"], "Dax takes the water from Varn.")
        document = storydoc.Document.from_cells([varn, dax, cells.PlotCell("Motherhood", [meeting], [], "", False, None, "p1")])
        model = mock.Mock()
        model.complete.side_effect = [
            streamed("Dax took the water while Varn held her son, and the quartermaster Ilse looked away."),
        ]

        told = await scenes.SceneStep([meeting], model)(document)

        (plot,) = told.plots()
        (meeting_told,) = plot.nodes
        self.assertEqual((model.complete.call_count, meeting_told.characters(told)), (1, [varn]))
