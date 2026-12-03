import collections.abc
import pathlib
import tempfile
import asyncio
import threading
import unittest
from unittest import mock

import cortexgrid_infer
import fastapi.testclient

from server import api, jobs
from authordoc import storydoc
from authordoc.storydoc import cells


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


class GenerateBlurb(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.document = pathlib.Path(self._dir.name) / f"story{storydoc.EXTENSION}"
        self.written = storydoc.Document.from_cells(
            [
                cells.TitlePageCell(title="Veriona"),
                cells.ChapterCell("One"),
                cells.MarkdownCell(unique_id="lantern", markdown_text="The lantern had gone out."),
                cells.ChapterCell("Two"),
                cells.MarkdownCell(unique_id="door", markdown_text="The door stood open."),
                cells.BlurbCell(),
            ]
        ).serialize()
        self.document.write_text(self.written, encoding="utf-8")

        def _restore_model():
            api.app.state.causal_deployment = None

        self.addCleanup(_restore_model)

        self.model = build_fake_completion_model(
            reply="A woman loses her name."
        )
        api.app.state.causal_deployment = build_fake_deployment(self.model)
        api.app.state.jobs = mock.create_autospec(jobs.ParallelJobsManager, instance=True)

    def test_runs_as_a_job_and_hands_the_blurb_back(self) -> None:
        started = fastapi.testclient.TestClient(api.app).post(
            "/generate/blurb",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        job = run_the_job_started()

        self.assertEqual(started.status_code, 202)
        self.assertEqual(
            job.snapshot(),
            {
                "kind": cells.BLURB,
                "text": "A woman loses her name.",
                "progress": {"written": 2, "chapters": 2},
            },
        )

    def test_leaves_the_document_alone(self) -> None:
        # The blurb comes back for the editor to place; a job that wrote it into
        # the file would be writing a cell the editor owns.
        fastapi.testclient.TestClient(api.app).post(
            "/generate/blurb",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        run_the_job_started()

        self.assertEqual(self.document.read_text(), self.written)

    def test_asking_after_a_job_nobody_started_is_a_miss(self) -> None:
        api.app.state.jobs.get.return_value = None
        client = fastapi.testclient.TestClient(api.app)
        response = client.get("/generate/blurb/status", params={"id": "nothing"})
        self.assertEqual(response.status_code, 404)

    def test_hands_back_what_the_job_reported(self) -> None:
        client = fastapi.testclient.TestClient(api.app)
        client.post(
            "/generate/blurb",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        api.app.state.jobs.get.return_value = api.app.state.jobs.start.call_args.args[0]
        api.app.state.jobs.reported.return_value = {
            "running": True,
            "error": None,
            "kind": cells.BLURB,
            "text": "",
            "progress": {"written": 1, "chapters": 2},
        }

        response = client.get("/generate/blurb/status", params={"id": str(self.document)})

        self.assertEqual(
            response.json(),
            {
                "running": True,
                "error": None,
                "kind": cells.BLURB,
                "text": "",
                "progress": {"written": 1, "chapters": 2},
            },
        )

    def test_says_how_much_of_the_story_it_has_read_while_it_reads(self) -> None:
        # The one division the work has is chapters, and it is what the editor
        # draws its bar from — so it has to be answerable mid-job, not after.
        entered = threading.Semaphore(0)
        release = threading.Event()

        async def complete(*_args, **_kwargs) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
            entered.release()
            await asyncio.to_thread(release.wait, 5)
            yield cortexgrid_infer.CompletionChunk(content="A woman loses her name.")

        self.model.complete.side_effect = complete
        fastapi.testclient.TestClient(api.app).post(
            "/generate/blurb",
            json={"path": str(self.document), "text": self.document.read_text()},
        )
        job = api.app.state.jobs.start.call_args.args[0]
        executing = job.execute()
        running = threading.Thread(target=asyncio.run, args=(executing,))
        running.start()
        self.assertTrue(entered.acquire(timeout=5))

        self.assertEqual(job.snapshot()["progress"], {"written": 0, "chapters": 2})

        release.set()
        running.join(5)
        self.assertEqual(job.snapshot()["progress"], {"written": 2, "chapters": 2})


if __name__ == "__main__":
    unittest.main()
