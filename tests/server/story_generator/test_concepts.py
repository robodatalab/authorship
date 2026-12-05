import unittest
import collections.abc
from unittest import mock

from authordoc import storydoc
from authordoc.iterators import salient_concepts_iterator
from authordoc.storydoc import cells
import cortexgrid_infer
from server.story_generator.stages import concepts


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


class DescribeConceptsStepCall(unittest.IsolatedAsyncioTestCase):
    async def test_describes_only_the_authors_concepts(self) -> None:
        document = storydoc.Document.from_cells([cells.SalientConceptCell("Motherhood", [], "", False, "k1")])
        model = mock.Mock()
        model.complete.side_effect = [
            streamed("### Motherhood\nA mother's care.\n\n### Brutal father\nA father who rules by fear."),
        ]

        described = await concepts.DescribeConceptsStep(model)(document)

        model.complete.assert_called_once_with(
            [
                {"role": "system", "content": concepts.DESCRIPTION_INSTRUCTIONS},
                {"role": "user", "content": "The author's concepts:\n### Motherhood\n"},
            ],
        )
        (motherhood,) = salient_concepts_iterator.SalientConceptsIterator(described)
        self.assertEqual((motherhood.title, motherhood.description), ("Motherhood", "A mother's care."))

    async def test_the_concepts_come_first_in_the_story(self) -> None:
        # The author added two concepts in the Salient Concepts tab, after the prologue.
        document = storydoc.Document.from_cells(
            [
                cells.MarkdownCell("Prologue.", False, "m1"),
                cells.SalientConceptCell("Motherhood", [], "", False, "k1"),
                cells.SalientConceptCell("War", [], "", False, "k2"),
            ]
        )
        model = mock.Mock()
        model.complete.side_effect = [streamed("### Motherhood\nA mother's care.\n\n### War\nA war.")]

        described = await concepts.DescribeConceptsStep(model)(document)

        motherhood, war, prologue = described.cells
        self.assertEqual(motherhood.unique_id, "k1")
        self.assertEqual(war.unique_id, "k2")
        self.assertEqual(prologue.unique_id, "m1")
