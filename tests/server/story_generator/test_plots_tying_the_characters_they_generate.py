import unittest
import collections.abc
from unittest import mock

from authordoc import storydoc
from authordoc.iterators import plots_iterator
from authordoc.storydoc import cells
import cortexgrid_infer
from server.story_generator import stages


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


class PlotsTyingTheCharactersTheyGenerate(unittest.IsolatedAsyncioTestCase):
    async def test_ties_a_character_an_end_generates_to_the_plot_and_its_concept(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn", "A captain.", False, "v1", ["k1"])
        document = storydoc.Document.from_cells([concept, varn])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn | Varn learns she is pregnant.\n"
                "4 | mars, the base | Varn, Dr Okafor | Dr Okafor delivers Varn's son."
            ),
            streamed("The base's only doctor."),
        ]
        lay_out, ends, _, _ = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)

        with_the_ends = await ends(laid_out)

        (plot,) = plots_iterator.PlotsIterator(with_the_ends)
        varn_of_the_plot, okafor = plot.characters(with_the_ends)
        self.assertEqual(
            (varn_of_the_plot, okafor.title, okafor.concepts(with_the_ends)),
            (varn, "Dr Okafor", [concept]),
        )

    async def test_ties_a_character_an_event_between_the_ends_generates_to_the_plot_and_its_concept(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn", "A captain.", False, "v1", ["k1"])
        document = storydoc.Document.from_cells([concept, varn])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn | Varn learns she is pregnant.\n"
                "4 | mars, the base | Varn | Varn raises her son on Mars."
            ),
            streamed("2 | earth, Varn's house | Varn, Mira | Varn tells her sister Mira."),
            streamed("Varn's sister."),
            streamed("3 | mars, the base | Varn | Varn gives birth on Mars."),
        ]
        lay_out, ends, second_event, third_event = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)
        with_the_ends = await ends(laid_out)
        with_the_second_event = await second_event(with_the_ends)

        with_every_event = await third_event(with_the_second_event)

        (plot,) = plots_iterator.PlotsIterator(with_every_event)
        varn_of_the_plot, mira = plot.characters(with_every_event)
        self.assertEqual(
            (varn_of_the_plot, mira.title, mira.concepts(with_every_event)),
            (varn, "Mira", [concept]),
        )

    async def test_leaves_a_character_of_the_cast_an_event_names_as_it_is(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn", "A captain.", False, "v1", ["k1"])
        dax = cells.CharacterCell("Dax", "A thief.", False, "d1")
        document = storydoc.Document.from_cells([concept, varn, dax])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn, Dax | Dax steals Varn's ration card.\n"
                "4 | mars, the base | Varn | Varn raises her son on Mars."
            ),
        ]
        lay_out, ends, _, _ = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)

        with_the_ends = await ends(laid_out)

        dax_after = with_the_ends.cell_with_id("d1")
        (plot,) = plots_iterator.PlotsIterator(with_the_ends)
        self.assertEqual(
            (plot.characters(with_the_ends), dax_after.concepts(with_the_ends)),
            ([varn], []),
        )
