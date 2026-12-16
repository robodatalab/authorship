import unittest
from unittest import mock

import fastapi.testclient

from server import api, jobs


class Jobs(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        api.app.state.jobs = mock.create_autospec(jobs.ParallelJobsManager, instance=True)

    def test_stops_the_job_it_is_asked_to(self) -> None:
        job = mock.create_autospec(jobs.Job, instance=True)
        job.target = "/stories/story.author"
        api.app.state.jobs.get.return_value = job

        response = fastapi.testclient.TestClient(api.app).post(
            "/jobs/cancel", json={"path": "/stories/story.author", "id": "job1"}
        )

        self.assertEqual(response.status_code, 200)
        api.app.state.jobs.cancel.assert_called_once_with("job1")

    def test_stopping_a_job_nobody_started_is_a_miss(self) -> None:
        api.app.state.jobs.get.return_value = None

        response = fastapi.testclient.TestClient(api.app).post(
            "/jobs/cancel", json={"path": "/stories/story.author", "id": "job1"}
        )

        self.assertEqual(response.status_code, 404)

    def test_stopping_a_job_running_on_another_file_is_a_miss(self) -> None:
        job = mock.create_autospec(jobs.Job, instance=True)
        job.target = "/stories/another.author"
        api.app.state.jobs.get.return_value = job

        response = fastapi.testclient.TestClient(api.app).post(
            "/jobs/cancel", json={"path": "/stories/story.author", "id": "job1"}
        )

        self.assertEqual(response.status_code, 404)
        api.app.state.jobs.cancel.assert_not_called()


if __name__ == "__main__":
    unittest.main()
