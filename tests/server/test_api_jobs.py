import unittest
from unittest import mock

import fastapi.testclient

from server import api, jobs


class Jobs(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        api.app.state.jobs = mock.create_autospec(jobs.ParallelJobsManager, instance=True)

    def test_stops_the_job_on_the_file_it_is_asked_to(self) -> None:
        response = fastapi.testclient.TestClient(api.app).post(
            "/jobs/cancel", json={"path": "/stories/story.author"}
        )

        self.assertEqual(response.status_code, 200)
        api.app.state.jobs.cancel.assert_called_once_with("/stories/story.author")

    def test_stopping_a_job_nobody_started_is_a_miss(self) -> None:
        api.app.state.jobs.get.return_value = None

        response = fastapi.testclient.TestClient(api.app).post(
            "/jobs/cancel", json={"path": "/stories/story.author"}
        )

        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
