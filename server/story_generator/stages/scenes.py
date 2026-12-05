from __future__ import annotations

import uuid

from authordoc import storydoc
from authordoc.storydoc import cells
from authordoc.iterators import plots_iterator, story_words_iterator
import cortexgrid
import cortexgrid_infer
from server.story_generator import stage

SCENE_INSTRUCTIONS = """You write one scene of an interactive story, the way a text adventure such as Zork shows a location: whoever reads it may have come to it from anywhere in the story, so it stands on its own. It says nothing of what happened before it, and nothing of what may happen after it. You are the story's narrator and its only witness: you never take part in what happens and never mention yourself. Write in the third person and the past tense.

You are given where the scene takes place and what happens there. Tell it.

Write two to five paragraphs of prose and nothing else."""


class SceneStep(stage.StageStep):
    """The scene that tells the events, written from the first of them into a
    markdown cell that every one of them points at."""

    def __init__(self, events: list[cells.PlotNode], model: cortexgrid_infer.CompletingModel) -> None:
        self._events = events
        self._model = model

    async def __call__(self, document: storydoc.Document) -> storydoc.Document:
        event, *_ = self._events
        place = event.place(document)
        place_name = "" if place is None else place.title
        characters = event.characters(document)
        who = ", ".join(character.title for character in characters) or "no one named"
        request = f"Where: {place_name}\nWho: {who}\n\nWhat happens:\n{event.summary}"
        messages = [{"role": "system", "content": SCENE_INSTRUCTIONS}, {"role": "user", "content": request}]
        streamed = self._model.complete(messages)
        chunks = [chunk.content async for chunk in streamed]
        written = "".join(chunks)
        scene = written.strip()

        cell = cells.MarkdownCell(scene, False, str(uuid.uuid4()))
        told = document.clone()
        told.set_cells([*told.cells, cell])
        story_words = story_words_iterator.StoryWordsIterator(told)
        scene_words = story_words.range_between(cell.unique_id, 0, len(scene))
        for event in self._events:
            plot = plots_iterator.get_plot_of_node(told, event)
            event_told = plot.get_node_by_id(event.node_id)
            event_told.set_story_word_range(scene_words)
        return told


class Scenes(stage.Stage):

    def __init__(self, deployment: cortexgrid.Deployment[cortexgrid_infer.CompletingModel]) -> None:
        self._deployment = deployment

    def run(self, document: storydoc.Document) -> list[stage.StageStep]:
        model = self._deployment.client_async()
        # Events at the same moment and in the same place are one scene.
        events_of_scene: dict[tuple[str, str], list[cells.PlotNode]] = {}
        plots = plots_iterator.PlotsIterator(document)
        for plot in plots:
            for event in plot.nodes:
                events = events_of_scene.setdefault((event.timestamp, event.place_id), [])
                events.append(event)
        scene_steps: list[stage.StageStep] = [SceneStep(events, model) for events in events_of_scene.values()]
        return scene_steps

