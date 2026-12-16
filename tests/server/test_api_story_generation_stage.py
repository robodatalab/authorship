import collections.abc
import pathlib
import asyncio
import unittest
from unittest import mock

import cortexgrid_infer
import fastapi.testclient

from server import api, jobs


DEFAULT_REPLY = (
    '{"nodes": [{"id": 1, "title": "scene", "start": 0, "end": 1}], "edges": []}'
)


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


def build_fake_completion_model(reply: str = DEFAULT_REPLY) -> mock.MagicMock:
    model = mock.MagicMock()
    model.complete.side_effect = lambda messages, **_: streamed(reply)
    return model


def build_fake_deployment(model: mock.MagicMock) -> mock.MagicMock:
    deployment = mock.MagicMock()
    deployment.client_async.return_value = model
    return deployment


def run_the_job_started() -> jobs.Job:
    job = api.app.state.jobs.start.call_args.args[0]
    executing = job.execute()
    asyncio.run(executing)
    return job


class StoryGenerationStage(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        self.document = pathlib.Path("/stories/story.author")
        api.app.state.jobs = mock.create_autospec(jobs.ParallelJobsManager, instance=True)

        def _restore_model():
            api.app.state.writing_deployment = None

        self.addCleanup(_restore_model)

    def test_runs_the_stage_on_the_story_the_editor_sends(self) -> None:
        model = build_fake_completion_model("### Motherhood\nA mother's care.")
        api.app.state.writing_deployment = build_fake_deployment(model)

        fastapi.testclient.TestClient(api.app).post(
            "/generate/story",
            json={
                "path": str(self.document),
                "story": '<!-- cell: salient-concept id="k1" title="Motherhood" -->\n',
                "stage": "concepts",
            },
        )
        job = run_the_job_started()

        self.assertEqual(
            job.snapshot()["story"],
            '<!-- cell: salient-concept id="k1" title="Motherhood" -->\n\nA mother\'s care.\n',
        )

    def test_answers_with_the_id_of_the_job_it_started(self) -> None:
        model = build_fake_completion_model()
        api.app.state.writing_deployment = build_fake_deployment(model)

        response = fastapi.testclient.TestClient(api.app).post(
            "/generate/story",
            json={"path": str(self.document), "story": "", "stage": "concepts"},
        )
        started_job = api.app.state.jobs.start.call_args.args[0]

        self.assertEqual(response.json(), {"id": started_job.id})

    def test_a_stage_it_does_not_know_is_refused(self) -> None:
        model = build_fake_completion_model()
        api.app.state.writing_deployment = build_fake_deployment(model)

        response = fastapi.testclient.TestClient(api.app).post(
            "/generate/story",
            json={"path": str(self.document), "story": "", "stage": "epilogue"},
        )

        self.assertEqual(response.status_code, 400)

    def test_a_story_no_stage_ran_on_has_no_story_generation(self) -> None:
        api.app.state.jobs.get.return_value = None

        response = fastapi.testclient.TestClient(api.app).get("/generate/story/status", params={"id": str(self.document)})

        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
