import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as AssignStoryTextToPlot from "../../../extension/vscode_runtime/runtime_commands/assign_story_text_to_plot";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";

Vitest.describe(
    "AssignStoryTextToPlotCommand — adds the selected words to a plot's trajectory",
    () => {
        Vitest.it(
            "adds a node holding every word the selection touches",
            () => {
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    vscode.Uri.file("/stories/story.author"),
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

She finds the door.
`,
                );
                vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
                    "3f1c0e2a-0000-4000-8000-000000000001",
                );

                new AssignStoryTextToPlot.AssignStoryTextToPlotCommand(
                    "p1",
                    "c1",
                    5,
                    13,
                ).invoke(session);

                Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                    nodes: [
                        new PlotCell.PlotNode(
                            "3f1c0e2a-0000-4000-8000-000000000001",
                            new StoryWordRange.StoryWordRange("c1", 4, 17),
                        ),
                    ],
                });
            },
        );

        Vitest.it("adds nothing when the words are a node already", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" nodes="n1:c1:4-17" id="p1" -->

She finds the door.
`,
            );

            new AssignStoryTextToPlot.AssignStoryTextToPlotCommand(
                "p1",
                "c1",
                5,
                13,
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [
                    new PlotCell.PlotNode(
                        "n1",
                        new StoryWordRange.StoryWordRange("c1", 4, 17),
                    ),
                ],
            });
        });

        Vitest.it("adds nothing when the selection touches no word", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: plot title="The door" id="p1" -->

She finds the door.
`,
            );

            new AssignStoryTextToPlot.AssignStoryTextToPlotCommand(
                "p1",
                "c1",
                3,
                4,
            ).invoke(session);

            Vitest.expect(session.document.cellWithId("p1")).toMatchObject({
                nodes: [],
            });
        });

        Vitest.it("keeps the concepts the plot references", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door. He heard the bell.

<!-- cell: salient-concept id="k1" title="Motherhood" -->

A mother puts her child first.

<!-- cell: plot title="The door" concepts="k1" id="p1" -->

She finds the door.
`,
            );

            new AssignStoryTextToPlot.AssignStoryTextToPlotCommand(
                "p1",
                "c1",
                5,
                13,
            ).invoke(session);

            const plot = session.document.cellWithId("p1") as PlotCell.PlotCell;
            const concepts = plot.concepts(session.document);
            const motherhood = session.document.cellWithId("k1");
            Vitest.expect(concepts).toEqual([motherhood]);
        });
    },
);
