import unittest
import collections.abc
from unittest import mock

from authordoc import storydoc
from authordoc.iterators import plots_iterator
from authordoc.storydoc import cells
import cortexgrid_infer
import parameterized
from server.story_generator import stages
from server.story_generator.stages import mesh


async def streamed(reply: str) -> collections.abc.AsyncIterator[cortexgrid_infer.CompletionChunk]:
    yield cortexgrid_infer.CompletionChunk(content=reply)


class PlotMeshingTest(unittest.TestCase):

    def test_matrix_to_unique_tuples(self):
        self.assertSequenceEqual(
            mesh.matrix_to_connectivity_trajectory([[0, 1, 2], [1, 2, 0], [2, 0, 1]]),
            [
                set(),
                {(0, 1), (1, 2), (0, 2)},
                {(0, 2), (0, 1), (1, 2)},
            ],
        )

        self.assertSequenceEqual(
            mesh.matrix_to_connectivity_trajectory([[1, 2], [3, 1], [2, 3], [1, 0]]),
            [
                {(0, 1), (1, 3)},
                {(0, 2), (2, 3), (0, 3)},
            ],
        )

    @parameterized.parameterized.expand(
        [
            (
                "two_plots_meet_at_every_step",
                2,
                4,
                [[1, 1, 1, 1], [0, 0, 0, 0]],
                [{(0, 1)}, {(0, 1)}, {(0, 1)}, {(0, 1)}],
            ),
            (
                "one_of_three_plots_sits_out_at_every_step",
                3,
                6,
                [
                    [0, 2, 1, 0, 2, 1],
                    [2, 1, 0, 2, 1, 0],
                    [1, 0, 2, 1, 0, 2],
                ],
                [{(1, 2)}, {(0, 2)}, {(0, 1)}, {(1, 2)}, {(0, 2)}, {(0, 1)}],
            ),
            (
                "four_plots_meet_in_two_pairs_at_every_step",
                4,
                6,
                [
                    [3, 2, 1, 3, 2, 1],
                    [2, 3, 0, 2, 3, 0],
                    [1, 0, 3, 1, 0, 3],
                    [0, 1, 2, 0, 1, 2],
                ],
                [
                    {(0, 3), (1, 2)},
                    {(0, 2), (1, 3)},
                    {(0, 1), (2, 3)},
                    {(0, 3), (1, 2)},
                    {(0, 2), (1, 3)},
                    {(0, 1), (2, 3)},
                ],
            ),
        ]
    )
    def test_round_robin(
        self,
        _,
        n_plots: int,
        traj_len: int,
        expected_matrix: list[list[int]],
        expected_trajectory: list[set[tuple[int, int]]],
    ):
        matrix = mesh.build_round_robin_plot_matrix(n_plots, traj_len)
        trajectory = mesh.matrix_to_connectivity_trajectory(matrix)

        self.assertSequenceEqual(matrix, expected_matrix)
        self.assertSequenceEqual(trajectory, expected_trajectory)


class MeshRunTest(unittest.IsolatedAsyncioTestCase):

    def setUp(self):
        first_plot = cells.PlotCell(
            "plot 1",
            [
                cells.PlotNode("p1e1", None, "1", "h1", [], "Plot 1, event 1."),
                cells.PlotNode("p1e2", None, "2", "h1", [], "Plot 1, event 2."),
                cells.PlotNode("p1e3", None, "3", "h1", [], "Plot 1, event 3."),
                cells.PlotNode("p1e4", None, "4", "h1", [], "Plot 1, event 4."),
            ],
            [],
            "",
            False,
            "plot-1",
        )
        second_plot = cells.PlotCell(
            "plot 2",
            [
                cells.PlotNode("p2e1", None, "1.5", "h2", [], "Plot 2, event 1."),
                cells.PlotNode("p2e2", None, "2.5", "h2", [], "Plot 2, event 2."),
                cells.PlotNode("p2e3", None, "3.5", "h2", [], "Plot 2, event 3."),
                cells.PlotNode("p2e4", None, "4.5", "h2", [], "Plot 2, event 4."),
            ],
            [],
            "",
            False,
            "plot-2",
        )
        house_1 = cells.PlaceCell("earth, house 1", "", False, "h1")
        house_2 = cells.PlaceCell("earth, house 2", "", False, "h2")
        self.document = storydoc.Document.from_cells([house_1, house_2, first_plot, second_plot])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [
            streamed("intersection location | intersection"),
            streamed("intersection location | intersection"),
            streamed("intersection location | intersection"),
            streamed("intersection location | intersection"),
        ]
        self.mesh = stages.Mesh(deployment)

    async def test_meshing_rewrites_the_events_that_meet(self):
        first_step, second_step, third_step, fourth_step = self.mesh.run(self.document)

        first_document = await first_step(self.document)
        second_document = await second_step(first_document)
        third_document = await third_step(second_document)
        fourth_document = await fourth_step(third_document)

        _, _, meshed_first, meshed_second, intersection = fourth_document.cells
        self.assertEqual(intersection.title, "intersection location")
        self.assertSequenceEqual(
            meshed_first.nodes,
            [
                cells.PlotNode("p1e1", None, "1", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p1e2", None, "2", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p1e3", None, "3", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p1e4", None, "4", intersection.unique_id, [], "intersection"),
            ],
        )
        self.assertSequenceEqual(
            meshed_second.nodes,
            [
                cells.PlotNode("p2e1", None, "1", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p2e2", None, "2", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p2e3", None, "3", intersection.unique_id, [], "intersection"),
                cells.PlotNode("p2e4", None, "4", intersection.unique_id, [], "intersection"),
            ],
        )


class MeshStepCharacters(unittest.IsolatedAsyncioTestCase):
    async def test_the_events_that_meet_take_part_with_the_characters_of_both(self):
        varn = cells.CharacterCell("Varn", "", False, "v1")
        dax = cells.CharacterCell("Dax", "", False, "x1")
        lia = cells.CharacterCell("Lia", "", False, "d1")
        first_plot = cells.PlotCell("plot 1", [cells.PlotNode("p1e1", None, "1", "", ["v1", "d1"], "Varn hides the water.")], [], "", False, "plot-1")
        second_plot = cells.PlotCell("plot 2", [cells.PlotNode("p2e1", None, "1", "", ["x1", "v1"], "Dax searches the base.")], [], "", False, "plot-2")
        document = storydoc.Document.from_cells([varn, dax, lia, first_plot, second_plot])
        model = mock.Mock()
        deployment = mock.Mock()
        deployment.client_async.return_value = model
        model.complete.side_effect = [streamed("mars, the base | Dax finds the water Varn hid.")]
        (meeting,) = stages.Mesh(deployment).run(document)

        meshed = await meeting(document)

        first, second = plots_iterator.PlotsIterator(meshed)
        self.assertEqual(
            (first.nodes[0].characters(meshed), second.nodes[0].characters(meshed)),
            ([varn, lia, dax], [varn, lia, dax]),
        )
