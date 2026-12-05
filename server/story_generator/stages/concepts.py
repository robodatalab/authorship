from __future__ import annotations

import re

from authordoc import storydoc
from authordoc.iterators import salient_concepts_iterator
from authordoc.storydoc import cells
import cortexgrid
import cortexgrid_infer
from server.story_generator import stage

# Where the author adds the concepts: the metadata pane's button that adds a concept.
DESCRIPTION_INSTRUCTIONS = """You help an author describe what an interactive story is about: its salient concepts, the ideas a reader should come away understanding, though the story never states them.

A concept is either a general theme the story is built on, such as motherhood, war or justice, or a story-specific hook that keeps a reader wanting to learn more, such as a stranger stranded under the surface of Mars. Every concept will get a plot of its own that illustrates it.

You are given the concepts the author has chosen, each under its title. Describe every one of them, in the light of the others: in one to three sentences, what it is really about, and in what light the story shows it. A general theme is defined the way an encyclopedia defines the idea, narrowed to how this story uses it. A story-specific hook is described by its role in the story: what it is, what drives it, and why a reader wants to learn more. Describe none as a list of events. Add no concept, and keep every title exactly as it is given.

Write every concept as its title on a line of its own, opened with "### ", followed by its description, and nothing else."""


def _read_concepts(written: str) -> list[tuple[str, str]]:
    """The concepts the model wrote, in order: each one's title and description."""
    _, *blocks = re.split(r"^### ", written, flags=re.MULTILINE)
    concepts: list[tuple[str, str]] = []
    for block in blocks:
        title, _, description = block.partition("\n")
        concept = (title.strip(), description.strip())
        concepts.append(concept)
    return concepts


class DescribeConceptsStep(stage.StageStep):
    """The description of every concept the author chose, each written in the
    light of the others, with the concepts put first in the story. No concept is
    added, and none taken out."""

    def __init__(self, model: cortexgrid_infer.CompletingModel) -> None:
        self._model = model

    async def __call__(self, document: storydoc.Document) -> storydoc.Document:
        concepts = salient_concepts_iterator.SalientConceptsIterator(document)
        concepts_under_their_titles = [f"### {concept.title}\n{concept.description}" for concept in concepts]
        chosen = "\n\n".join(concepts_under_their_titles) or "None yet."
        request = f"The author's concepts:\n{chosen}"
        messages = [{"role": "system", "content": DESCRIPTION_INSTRUCTIONS}, {"role": "user", "content": request}]
        streamed = self._model.complete(messages)
        chunks = [chunk.content async for chunk in streamed]
        written = "".join(chunks)
        concepts_written = written.strip()

        # A concept the model wrote no description for keeps the one it has; a
        # concept the author did not choose is not added.
        read = _read_concepts(concepts_written)
        description_of_title = dict(read)
        with_the_concepts_described = document.clone()
        concepts_to_describe = salient_concepts_iterator.SalientConceptsIterator(with_the_concepts_described)
        described = list(concepts_to_describe)
        for concept in described:
            description = description_of_title.get(concept.title, concept.description)
            concept.set_description(description)
        others = [cell for cell in with_the_concepts_described.cells if not isinstance(cell, cells.SalientConceptCell)]
        with_the_concepts_described.set_cells([*described, *others])
        return with_the_concepts_described




class Concepts(stage.Stage):

    def __init__(self, deployment: cortexgrid.Deployment[cortexgrid_infer.CompletingModel]) -> None:
        self._deployment = deployment

    def run(self, document: storydoc.Document) -> list[stage.StageStep]:
        model = self._deployment.client_async()
        describe_step = DescribeConceptsStep(model)
        concepts_steps: list[stage.StageStep] = [describe_step]
        return concepts_steps

