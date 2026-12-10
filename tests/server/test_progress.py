import asyncio
import unittest
from unittest import mock

from server import progress


class WithProgressTests(unittest.TestCase):
    def test_hands_out_every_item_unchanged(self) -> None:
        items = list(progress.with_progress(["One", "Two", "Three"], "reading the chapters"))

        self.assertEqual(items, ["One", "Two", "Three"])

    def test_reports_how_far_the_work_has_got_while_it_runs(self) -> None:
        identifying_plots = progress.WorkProgress("identifying plots")

        with progress.reporting_progress_to(identifying_plots):
            chapters = iter(
                progress.with_progress(["One", "Two", "Three"], "reading the chapters")
            )
            next(chapters)
            next(chapters)
            reported = identifying_plots.reported()

        self.assertEqual(
            reported,
            {
                "doing": "identifying plots",
                "done": 0,
                "of": None,
                "seconds": mock.ANY,
                "secondsPerItem": mock.ANY,
                "state": "running",
                "steps": [
                    {
                        "doing": "reading the chapters",
                        "done": 1,
                        "of": 3,
                        "seconds": mock.ANY,
                        "secondsPerItem": mock.ANY,
                        "state": "running",
                        "steps": [],
                    }
                ],
            },
        )

    def test_nests_the_work_done_inside_a_loop_under_that_loop(self) -> None:
        identifying_plots = progress.WorkProgress("identifying plots")

        with progress.reporting_progress_to(identifying_plots):
            for _ in progress.with_progress(["first", "second"], "passes"):
                for _ in progress.with_progress(["One", "Two"], "reading the chapters"):
                    pass

        self.assertEqual(
            identifying_plots.reported(),
            {
                "doing": "identifying plots",
                "done": 0,
                "of": None,
                "seconds": mock.ANY,
                "secondsPerItem": mock.ANY,
                "state": "done",
                "steps": [
                    {
                        "doing": "passes",
                        "done": 2,
                        "of": 2,
                        "seconds": mock.ANY,
                        "secondsPerItem": mock.ANY,
                        "state": "done",
                        "steps": [
                            {
                                "doing": "reading the chapters",
                                "done": 2,
                                "of": 2,
                                "seconds": mock.ANY,
                                "secondsPerItem": mock.ANY,
                                "state": "done",
                                "steps": [],
                            },
                            {
                                "doing": "reading the chapters",
                                "done": 2,
                                "of": 2,
                                "seconds": mock.ANY,
                                "secondsPerItem": mock.ANY,
                                "state": "done",
                                "steps": [],
                            },
                        ],
                    }
                ],
            },
        )

    def test_reports_work_of_unknown_length_without_a_total(self) -> None:
        identifying_plots = progress.WorkProgress("identifying plots")

        with progress.reporting_progress_to(identifying_plots):
            for _ in progress.with_progress(iter(["One", "Two"]), "reading the chapters"):
                pass

        self.assertEqual(
            identifying_plots.reported()["steps"],
            [
                {
                    "doing": "reading the chapters",
                    "done": 2,
                    "of": None,
                    "seconds": mock.ANY,
                    "secondsPerItem": mock.ANY,
                    "state": "done",
                    "steps": [],
                }
            ],
        )


class TimePerItemTests(unittest.TestCase):
    def test_follows_the_recent_items_more_than_the_early_ones(self) -> None:
        identifying_plots = progress.WorkProgress("identifying plots")

        with mock.patch(
            "server.progress.time.monotonic",
            side_effect=[0.0, 0.0, 1.0, 2.0, 5.0, 5.0, 5.0, 5.0, 5.0],
        ):
            with progress.reporting_progress_to(identifying_plots):
                for _ in progress.with_progress(["One", "Two", "Three"], "reading the chapters"):
                    pass
            reported = identifying_plots.reported()

        self.assertEqual(
            reported["steps"],
            [
                {
                    "doing": "reading the chapters",
                    "done": 3,
                    "of": 3,
                    "seconds": 5.0,
                    "secondsPerItem": 1.6,
                    "state": "done",
                    "steps": [],
                }
            ],
        )


class ReportingProgressOfAJobTests(unittest.IsolatedAsyncioTestCase):
    async def test_reports_the_items_of_a_stream_against_the_total_it_is_told(
        self,
    ) -> None:
        answering = progress.WorkProgress("answering")
        answers = mock.MagicMock()
        answers.__aiter__.return_value = [0.9, 0.2, 0.3]

        with progress.reporting_progress_to(answering):
            answered = [
                answer
                async for answer in progress.with_progress(answers, "asking", of=3)
            ]

        self.assertEqual(
            [answered, answering.reported()["steps"]],
            [
                [0.9, 0.2, 0.3],
                [
                    {
                        "doing": "asking",
                        "done": 3,
                        "of": 3,
                        "seconds": mock.ANY,
                        "secondsPerItem": mock.ANY,
                        "state": "done",
                        "steps": [],
                    }
                ],
            ],
        )

    async def test_collects_the_progress_of_jobs_running_together_apart(
        self,
    ) -> None:
        first_job = progress.WorkProgress("first job")
        second_job = progress.WorkProgress("second job")

        async def reading(work: progress.WorkProgress, chapters: list[str]) -> None:
            with progress.reporting_progress_to(work):
                for _ in progress.with_progress(chapters, "reading the chapters"):
                    await asyncio.sleep(0)

        await asyncio.gather(
            reading(first_job, ["One"]), reading(second_job, ["One", "Two"])
        )

        self.assertEqual(
            [first_job.reported()["steps"], second_job.reported()["steps"]],
            [
                [
                    {
                        "doing": "reading the chapters",
                        "done": 1,
                        "of": 1,
                        "seconds": mock.ANY,
                        "secondsPerItem": mock.ANY,
                        "state": "done",
                        "steps": [],
                    }
                ],
                [
                    {
                        "doing": "reading the chapters",
                        "done": 2,
                        "of": 2,
                        "seconds": mock.ANY,
                        "secondsPerItem": mock.ANY,
                        "state": "done",
                        "steps": [],
                    }
                ],
            ],
        )


if __name__ == "__main__":
    unittest.main()


class FractionCompletedTests(unittest.TestCase):
    def test_is_zero_before_any_item_is_done(self) -> None:
        writing = progress.WorkProgress("writing")

        with progress.reporting_progress_to(writing):
            chapters = iter(progress.with_progress(["One", "Two", "Three", "Four"], "chapters"))
            next(chapters)
            fraction_completed = writing.fraction_completed()

        self.assertEqual(fraction_completed, 0.0)

    def test_is_the_share_of_items_done(self) -> None:
        writing = progress.WorkProgress("writing")

        with progress.reporting_progress_to(writing):
            chapters = iter(progress.with_progress(["One", "Two", "Three", "Four"], "chapters"))
            next(chapters)
            next(chapters)
            next(chapters)
            fraction_completed = writing.fraction_completed()

        self.assertEqual(fraction_completed, 0.5)

    def test_counts_the_share_done_inside_the_item_in_progress(self) -> None:
        writing = progress.WorkProgress("writing")

        with progress.reporting_progress_to(writing):
            passes = iter(progress.with_progress(["first", "second"], "passes"))
            next(passes)
            for _ in progress.with_progress(["One", "Two"], "chapters"):
                pass
            next(passes)
            chapters = iter(progress.with_progress(["One", "Two"], "chapters"))
            next(chapters)
            next(chapters)
            fraction_completed = writing.fraction_completed()

        self.assertEqual(fraction_completed, 0.75)

    def test_is_one_once_the_work_is_done(self) -> None:
        writing = progress.WorkProgress("writing")

        with progress.reporting_progress_to(writing):
            for _ in progress.with_progress(["One", "Two"], "chapters"):
                pass

        self.assertEqual(writing.fraction_completed(), 1.0)
