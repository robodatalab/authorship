import * as Vitest from "vitest";

import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as PlotTrajectoryLanes from "../../../extension/webview/cell_types/PlotTrajectoryLanes";

Vitest.describe("the lanes of a plot's trajectory", () => {
    Vitest.it.each([
        {
            trajectory: "without nodes",
            nodeIds: [],
            edges: [],
            laneOfEachNode: [],
            edgesInLanes: [],
            lanesTaken: 0,
        },
        {
            trajectory: "of nodes nothing connects",
            nodeIds: ["a", "b", "c"],
            edges: [],
            laneOfEachNode: [0, 0, 0],
            edgesInLanes: [],
            lanesTaken: 1,
        },
        {
            trajectory: "of one chain",
            nodeIds: ["a", "b", "c"],
            edges: [
                new PlotCell.PlotEdge("ab", "a", "b"),
                new PlotCell.PlotEdge("bc", "b", "c"),
            ],
            laneOfEachNode: [0, 0, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ab", 0, 1, 0),
                new PlotTrajectoryLanes.PlotEdgeInALane("bc", 1, 2, 0),
            ],
            lanesTaken: 1,
        },
        {
            trajectory: "of a chain that skips a node",
            nodeIds: ["a", "b", "c"],
            edges: [new PlotCell.PlotEdge("ac", "a", "c")],
            laneOfEachNode: [0, 1, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ac", 0, 2, 0),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "that forks",
            nodeIds: ["a", "b", "c"],
            edges: [
                new PlotCell.PlotEdge("ac", "a", "c"),
                new PlotCell.PlotEdge("ab", "a", "b"),
            ],
            laneOfEachNode: [0, 0, 1],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ac", 0, 2, 1),
                new PlotTrajectoryLanes.PlotEdgeInALane("ab", 0, 1, 0),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "that joins",
            nodeIds: ["a", "b", "c"],
            edges: [
                new PlotCell.PlotEdge("ac", "a", "c"),
                new PlotCell.PlotEdge("bc", "b", "c"),
            ],
            laneOfEachNode: [0, 1, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ac", 0, 2, 0),
                new PlotTrajectoryLanes.PlotEdgeInALane("bc", 1, 2, 1),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "that forks and joins again",
            nodeIds: ["a", "b", "c", "d"],
            edges: [
                new PlotCell.PlotEdge("ab", "a", "b"),
                new PlotCell.PlotEdge("ac", "a", "c"),
                new PlotCell.PlotEdge("bd", "b", "d"),
                new PlotCell.PlotEdge("cd", "c", "d"),
            ],
            laneOfEachNode: [0, 0, 1, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ab", 0, 1, 0),
                new PlotTrajectoryLanes.PlotEdgeInALane("ac", 0, 2, 1),
                new PlotTrajectoryLanes.PlotEdgeInALane("bd", 1, 3, 0),
                new PlotTrajectoryLanes.PlotEdgeInALane("cd", 2, 3, 1),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "that leads back to a node written earlier",
            nodeIds: ["a", "b", "c"],
            edges: [new PlotCell.PlotEdge("ca", "c", "a")],
            laneOfEachNode: [0, 1, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ca", 2, 0, 0),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "of two chains running side by side",
            nodeIds: ["a", "b", "c", "d"],
            edges: [
                new PlotCell.PlotEdge("ac", "a", "c"),
                new PlotCell.PlotEdge("bd", "b", "d"),
            ],
            laneOfEachNode: [0, 1, 0, 1],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ac", 0, 2, 0),
                new PlotTrajectoryLanes.PlotEdgeInALane("bd", 1, 3, 1),
            ],
            lanesTaken: 2,
        },
        {
            trajectory: "with an edge from a node to itself",
            nodeIds: ["a", "b"],
            edges: [
                new PlotCell.PlotEdge("aa", "a", "a"),
                new PlotCell.PlotEdge("ab", "a", "b"),
            ],
            laneOfEachNode: [0, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ab", 0, 1, 0),
            ],
            lanesTaken: 1,
        },
        {
            trajectory: "with an edge to a node that is not in it",
            nodeIds: ["a", "b"],
            edges: [
                new PlotCell.PlotEdge("ax", "a", "x"),
                new PlotCell.PlotEdge("ab", "a", "b"),
            ],
            laneOfEachNode: [0, 0],
            edgesInLanes: [
                new PlotTrajectoryLanes.PlotEdgeInALane("ab", 0, 1, 0),
            ],
            lanesTaken: 1,
        },
    ])(
        "lays out a trajectory $trajectory",
        ({ nodeIds, edges, laneOfEachNode, edgesInLanes, lanesTaken }) => {
            const lanes = new PlotTrajectoryLanes.PlotTrajectoryLanes(
                nodeIds,
                edges,
            );

            Vitest.expect(lanes.laneOfEachNode).toEqual(laneOfEachNode);
            Vitest.expect(lanes.edgesInLanes).toEqual(edgesInLanes);
            Vitest.expect(lanes.lanesTaken).toBe(lanesTaken);
        },
    );
});
