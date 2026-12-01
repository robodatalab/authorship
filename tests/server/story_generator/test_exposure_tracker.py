import unittest

from authordoc import cells, storydoc
import parameterized
from server.story_generator.stages import validity


class ExposureTrackerGetExposure(unittest.TestCase):
    def setUp(self) -> None:
        self.motherhood = cells.SalientConceptCell("Motherhood", [], "A mother's care.", False, None, "k1")
        self.war = cells.SalientConceptCell("War", [], "A war.", False, None, "k2")
        varn_begun = cells.PlotCell(
            "Motherhood",
            [
                cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
                cells.PlotNode("e2", None, "2", "r1", [], "Varn shares her water with her son."),
                cells.PlotNode("e3", None, "3", "b1", [], "Varn leaves the base with her son."),
                cells.PlotNode("e4", None, "4", "u1", [], "Varn and her son find a spring."),
            ],
            [],
            "",
            False,
            None,
            "p1",
        )
        varn = varn_begun.with_concepts([self.motherhood])
        self.document = storydoc.Document.from_cells([self.motherhood, self.war, varn])

    @parameterized.parameterized.expand(
        [
            ("nothing_seen", [], 0.0),
            (
                "one_of_its_plots_four_events_seen",
                [cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son.")],
                0.25,
            ),
            (
                "every_event_of_its_plot_seen",
                [
                    cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son."),
                    cells.PlotNode("e2", None, "2", "r1", [], "Varn shares her water with her son."),
                    cells.PlotNode("e3", None, "3", "b1", [], "Varn leaves the base with her son."),
                    cells.PlotNode("e4", None, "4", "u1", [], "Varn and her son find a spring."),
                ],
                1.0,
            ),
        ]
    )
    def test_is_the_share_of_the_events_of_the_concepts_plots_seen(self, _, seen: list[cells.PlotNode], expected_exposure: float) -> None:
        tracker = validity.ExposureTracker(self.document)
        tracker.see(seen)

        exposure = tracker.get_exposure(self.motherhood)

        self.assertEqual(exposure, expected_exposure)

    def test_is_nothing_for_a_concept_no_plot_shows(self) -> None:
        tracker = validity.ExposureTracker(self.document)
        tracker.see([cells.PlotNode("e1", None, "1", "b1", [], "Dax takes the water from Varn and her son.")])

        exposure = tracker.get_exposure(self.war)

        self.assertEqual(exposure, 0.0)
