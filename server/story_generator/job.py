"""Generating a story with its author, as one of the server's jobs: a stage of the
workflow, run on the story."""

from __future__ import annotations

import pathlib
import typing

from authordoc import storydoc
from server import jobs
import server.progress
import server.story_generator.stage


class StoryGenerationJob(jobs.Job):
    kind = "story"

    def __init__(self, stage_name: str, stage: server.story_generator.stage.Stage, path: pathlib.Path, story: str) -> None:
        super().__init__(str(path))
        self._stage_name = stage_name
        self._stage = stage
        self._path = path
        self._story = story
        self.story_generated: str | None = None

    async def execute(self) -> None:
        document = storydoc.Document.deserialize(self._story, self._path)
        steps = self._stage.run(document)
        for step in server.progress.with_progress(steps, self._stage_name):
            document = await step(document)
        self.story_generated = document.serialize()

    def snapshot(self) -> dict[str, typing.Any]:
        progress = self.progress.reported()
        return {"progress": progress, "story": self.story_generated}
