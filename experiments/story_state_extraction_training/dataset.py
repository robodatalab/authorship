from __future__ import annotations

import random
import dataclasses

import torch.utils.data

from authordoc import storydoc
from authordoc.storydoc import cells
from authordoc.iterators import salient_concepts_iterator, story_words_iterator

UNRELATED_TEXTS_PER_CONCEPT = 8
FEWEST_EXAMPLES = 1


@dataclasses.dataclass(frozen=True)
class SalientConceptExamples:
    abstract: str
    related_examples: list[str]
    unrelated_texts: list[str]


@dataclasses.dataclass(frozen=True)
class SalientConceptTexts:
    abstract: str
    examples: list[str]
    unrelated_texts: list[str]


def distinct_ranges(word_ranges: list[cells.StoryWordRange]) -> list[cells.StoryWordRange]:
    ranges_by_place = {
        (word_range.cell_id, word_range.start, word_range.end): word_range
        for word_range in word_ranges
    }
    places_in_order = sorted(ranges_by_place)
    ranges = [ranges_by_place[place] for place in places_in_order]
    return ranges


def concept_covers(concept: cells.SalientConceptCell, span: cells.StoryWordRange) -> bool:
    return any(
        reference.story_word_range.cell_id == span.cell_id
        and reference.story_word_range.start <= span.start
        and span.end <= reference.story_word_range.end
        for reference in concept.references
    )


def salient_concept_texts(
        document: storydoc.Document,
        concept: cells.SalientConceptCell,
        concepts_of_the_story: list[cells.SalientConceptCell]
        ) -> SalientConceptTexts:
    concept_ranges = [reference.story_word_range for reference in concept.references]
    own_ranges = distinct_ranges(concept_ranges)
    story_words = story_words_iterator.StoryWordsIterator(document)
    examples = [story_words.text(r) for r in own_ranges]
    ranges_of_the_story = [
        reference.story_word_range
        for other in concepts_of_the_story
        for reference in other.references
    ]
    distinct_ranges_of_the_story = distinct_ranges(ranges_of_the_story)
    unrelated_texts = [
        story_words.text(r)
        for r in distinct_ranges_of_the_story
        if not concept_covers(concept, r)
    ]
    texts = SalientConceptTexts(concept.description, examples, unrelated_texts)
    return texts


class SalientConceptsDataset(torch.utils.data.Dataset[SalientConceptExamples]):

    def __init__(self, annotated_stories: list[storydoc.Document], rng: random.Random) -> None:
        self._rng = rng
        self._concepts: list[SalientConceptTexts] = []
        for story in annotated_stories:
            salient_concepts = salient_concepts_iterator.SalientConceptsIterator(story)
            concepts_of_the_story = list(salient_concepts)
            for concept in concepts_of_the_story:
                texts = salient_concept_texts(story, concept, concepts_of_the_story)
                if len(texts.examples) >= FEWEST_EXAMPLES and texts.unrelated_texts:
                    self._concepts.append(texts)

    def __len__(self) -> int:
        return len(self._concepts)

    def __getitem__(self, concept_idx: int) -> SalientConceptExamples:
        concept = self._concepts[concept_idx]
        unrelated_count = min(len(concept.unrelated_texts), UNRELATED_TEXTS_PER_CONCEPT)
        drawn_unrelated_texts = self._rng.sample(concept.unrelated_texts, unrelated_count)
        salient_concept_examples = SalientConceptExamples(
            concept.abstract,
            concept.examples,
            drawn_unrelated_texts,
        )
        return salient_concept_examples
