import random
import unittest

import parameterized

from experiments.story_state_extraction_training import dataset
from authordoc import storydoc


class SalientConceptsDatasetTests(unittest.TestCase):
    @parameterized.parameterized.expand([
        (
            "no_stories",
            [],
            0,
        ),
        (
            "every_concept_with_examples_and_unrelated_texts",
            [
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Door" words="m1:0-3, m1:4-7, m1:8-17, m1:18-26" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Bell" words="m1:27-36, m1:37-51, m1:52-64" -->\n',
            ],
            2,
        ),
        (
            "a_concept_with_one_example",
            [
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Door" words="m1:0-3" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Bell" words="m1:27-36, m1:37-51" -->\n',
            ],
            2,
        ),
        (
            "a_concept_without_examples_is_left_out",
            [
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Door" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Bell" words="m1:27-36, m1:37-51" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Her" words="m1:0-3" -->\n',
            ],
            2,
        ),
        (
            "a_concept_alone_in_its_story_has_no_unrelated_texts",
            [
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Door" words="m1:0-3, m1:4-7" -->\n',
            ],
            0,
        ),
        (
            "the_concepts_of_every_story",
            [
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Door" words="m1:0-3, m1:4-7" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Bell" words="m1:27-36, m1:37-51" -->\n',
                '<!-- cell: markdown id="m1" -->\n'
                '\n'
                'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
                '\n'
                '<!-- cell: salient-concept title="Bell" words="m1:18-26, m1:27-36" -->\n'
                '\n'
                '<!-- cell: salient-concept title="Door" words="m1:8-17" -->\n',
            ],
            4,
        ),
    ])
    def test_hold_one_item_per_concept_with_examples_and_unrelated_texts(
        self, _, story_texts: list[str], expected_concept_count: int
    ) -> None:
        annotated_stories = [storydoc.Document.deserialize(story_text) for story_text in story_texts]

        salient_concepts = dataset.SalientConceptsDataset(annotated_stories, random.Random(0))

        self.assertEqual(len(salient_concepts), expected_concept_count)

    @parameterized.parameterized.expand([
        (
            "all_the_examples_and_the_unrelated_texts_drawn",
            '<!-- cell: markdown id="m1" -->\n'
            '\n'
            'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
            '\n'
            '<!-- cell: salient-concept title="Door" words="m1:0-3, m1:4-7, m1:8-17, m1:18-26" -->\n'
            '\n'
            'What she saw.\n'
            '\n'
            '<!-- cell: salient-concept title="Bell" words="m1:27-36, m1:37-51, m1:52-64" -->\n'
            '\n'
            'What he heard.\n',
            dataset.SalientConceptExamples(
                abstract="What she saw.",
                related_examples=["She", "saw", "the door.", "He heard"],
                unrelated_texts=["It rang twice.", "Nobody came.", "the bell."],
            ),
        ),
        (
            "a_text_inside_one_of_the_concepts_ranges_is_not_unrelated_to_it",
            '<!-- cell: markdown id="m1" -->\n'
            '\n'
            'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
            '\n'
            '<!-- cell: salient-concept title="Door" words="m1:0-17, m1:18-26, m1:27-36, m1:37-51" -->\n'
            '\n'
            'What she saw.\n'
            '\n'
            '<!-- cell: salient-concept title="Seeing" words="m1:8-17, m1:52-64" -->\n'
            '\n'
            'Looking.\n',
            dataset.SalientConceptExamples(
                abstract="What she saw.",
                related_examples=["She saw the door.", "He heard", "the bell.", "It rang twice."],
                unrelated_texts=["Nobody came."],
            ),
        ),
    ])
    def test_hold_the_concepts_examples_and_a_draw_of_its_unrelated_texts(
        self, _, story_text: str, expected: dataset.SalientConceptExamples
    ) -> None:
        annotated_story = storydoc.Document.deserialize(story_text)

        salient_concepts = dataset.SalientConceptsDataset([annotated_story], random.Random(0))

        self.assertEqual(salient_concepts[0], expected)

    def test_draw_the_unrelated_texts_anew_every_time_a_concept_is_fetched(self) -> None:
        annotated_story = storydoc.Document.deserialize(
            '<!-- cell: markdown id="m1" -->\n'
            '\n'
            'She saw the door. He heard the bell. It rang twice. Nobody came.\n'
            '\n'
            '<!-- cell: salient-concept title="Door" words="m1:0-3, m1:4-7" -->\n'
            '\n'
            '<!-- cell: salient-concept title="Rest" words="m1:8-11, m1:12-17, m1:18-20, m1:21-26, m1:27-30, m1:31-36, m1:37-39, m1:40-44, m1:45-51, m1:52-58, m1:59-64" -->\n'
        )
        salient_concepts = dataset.SalientConceptsDataset([annotated_story], random.Random(0))

        first_draw = salient_concepts[0]
        second_draw = salient_concepts[0]

        self.assertEqual(
            first_draw.unrelated_texts,
            ["It", "came.", "the", "the", "rang", "heard", "bell.", "He"],
        )
        self.assertEqual(
            second_draw.unrelated_texts,
            ["rang", "bell.", "heard", "He", "came.", "door.", "the", "It"],
        )
