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


class PlotsKeepingTheCharactersWhatHappensNames(unittest.IsolatedAsyncioTestCase):
    async def test_leaves_out_a_character_of_the_cast_what_happens_does_not_name(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn", "A captain.", False, "v1", ["k1"])
        dax = cells.CharacterCell("Dax", "A thief.", False, "d1")
        document = storydoc.Document.from_cells([concept, varn, dax])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn, Dax | Varn learns she is pregnant.\n"
                "4 | mars, the base | Varn | Varn raises her son on Mars."
            ),
        ]
        lay_out, ends, _, _ = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)

        with_the_ends = await ends(laid_out)

        (plot,) = plots_iterator.PlotsIterator(with_the_ends)
        the_start, *_ = plot.nodes
        self.assertEqual(the_start.characters(with_the_ends), [varn])

    async def test_adds_no_character_what_happens_does_not_name(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn", "A captain.", False, "v1", ["k1"])
        document = storydoc.Document.from_cells([concept, varn])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn | Varn learns she is pregnant.\n"
                "4 | mars, the base | Varn, Dr Okafor | Varn gives birth alone."
            ),
        ]
        lay_out, ends, _, _ = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)

        with_the_ends = await ends(laid_out)

        (plot,) = plots_iterator.PlotsIterator(with_the_ends)
        *_, the_end = plot.nodes
        self.assertEqual((model.complete.call_count, the_end.characters(with_the_ends)), (1, [varn]))

    async def test_keeps_a_character_what_happens_names_by_one_of_their_names(self) -> None:
        concept = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, "k1")
        varn = cells.CharacterCell("Varn Hale", "A captain.", False, "v1", ["k1"])
        document = storydoc.Document.from_cells([concept, varn])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed(
                "1 | earth, Varn's house | Varn Hale | Varn's ship is grounded.\n"
                "4 | mars, the base | Varn Hale | Captain Hale raises her son on Mars."
            ),
        ]
        lay_out, ends, _, _ = stages.Plots(deployment).run(document)
        laid_out = await lay_out(document)

        with_the_ends = await ends(laid_out)

        (plot,) = plots_iterator.PlotsIterator(with_the_ends)
        the_start, *_, the_end = plot.nodes
        self.assertEqual((the_start.characters(with_the_ends), the_end.characters(with_the_ends)), ([varn], [varn]))
