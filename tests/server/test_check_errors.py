import asyncio
import pathlib
import unittest
from unittest import mock

from server import writing_tools


class CheckErrorsJobExecute(unittest.TestCase):
    def test_reports_an_error_with_the_cell_it_is_in_and_its_place_in_the_cell_text(self) -> None:
        story = """<!-- cell: markdown id="c1" -->

The lantern had gone out.

<!-- cell: markdown id="c2" -->

A door stood open.

I like to swimming.
"""
        model = mock.MagicMock()
        model.rewrite = mock.AsyncMock(
            side_effect=["The lantern had gone out.", "A door stood open.", "I like swimming."]
        )
        deployment = mock.MagicMock()
        deployment.client_async.return_value = model
        path = pathlib.Path("/stories/the_door.author")
        job = writing_tools.CheckErrorsJob(deployment, path, story, None)

        executing = job.execute()
        asyncio.run(executing)

        snapshot = job.snapshot()
        self.assertEqual(
            snapshot,
            {
                "findings": [
                    {
                        "cellId": "c2",
                        "startCharacterOffsetInCell": 27,
                        "endCharacterOffsetInCell": 30,
                        "wordsInTheCell": "to ",
                        "isVisible": True,
                        "ruleThatFoundTheError": "grammar:deletion",
                        "isAnErrorOf": "grammar",
                        "reasonForError": "As written:\n\nI like to swimming.\n\nAs it would read:\n\nI like swimming.",
                        "correctVersion": "",
                    }
                ]
            },
        )

    def test_checks_only_the_lines_selected(self) -> None:
        story = """<!-- cell: markdown id="c1" -->

I like to swimming.

<!-- cell: markdown id="c2" -->

I like to running.
"""
        model = mock.MagicMock()
        model.rewrite = mock.AsyncMock(side_effect=["I like running."])
        deployment = mock.MagicMock()
        deployment.client_async.return_value = model
        path = pathlib.Path("/stories/the_door.author")
        job = writing_tools.CheckErrorsJob(deployment, path, story, (6, 6))

        executing = job.execute()
        asyncio.run(executing)

        snapshot = job.snapshot()
        self.assertEqual(
            snapshot,
            {
                "findings": [
                    {
                        "cellId": "c2",
                        "startCharacterOffsetInCell": 7,
                        "endCharacterOffsetInCell": 10,
                        "wordsInTheCell": "to ",
                        "isVisible": True,
                        "ruleThatFoundTheError": "grammar:deletion",
                        "isAnErrorOf": "grammar",
                        "reasonForError": "As written:\n\nI like to running.\n\nAs it would read:\n\nI like running.",
                        "correctVersion": "",
                    }
                ]
            },
        )


if __name__ == "__main__":
    unittest.main()
