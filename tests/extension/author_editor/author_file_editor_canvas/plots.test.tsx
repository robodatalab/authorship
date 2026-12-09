import * as Vitest from "vitest";
import * as AuthorFileEditorCell from "../../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import type * as AuthorFileEditorSelectionFence from "../../../../extension/webview/author_editor_old/AuthorFileEditorSelectionFence";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the plots the story weaves", () => {
    const THE_BELL = new PlotCell.PlotCell(
        "The bell",
        [
            new PlotCell.PlotNode(
                "n1",
                new StoryWordRange.StoryWordRange("m1", 0, 3),
            ),
        ],
        [],
        "He hears the bell.",
        false,
        "p1",
    );
    const THE_DOOR = new PlotCell.PlotCell(
        "The door",
        [
            new PlotCell.PlotNode(
                "n1",
                new StoryWordRange.StoryWordRange("m1", 9, 15),
            ),
            new PlotCell.PlotNode(
                "n2",
                new StoryWordRange.StoryWordRange("m1", 0, 8),
            ),
        ],
        [],
        "She opens the door.",
        false,
        "p2",
    );

    function ShowsTheHighlights() {
        const storyTextHighlights =
            AuthorFileEditorCell.useAuthorFileEditorCellStoryTextHighlights();
        return (
            <div
                className="test-highlights"
                data-highlights={JSON.stringify(storyTextHighlights ?? [])}
            />
        );
    }

    Vitest.it(
        "highlights none of the words until a plot is selected",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_BELL,
                    THE_DOOR,
                ],
                cellDrawings: { markdown: () => <ShowsTheHighlights /> },
            });

            const highlightsDrawn =
                document.querySelector<HTMLElement>(".test-highlights")!.dataset
                    .highlights!;
            Vitest.expect(JSON.parse(highlightsDrawn)).toEqual([]);
        },
    );

    Vitest.it(
        "highlights every span of the selected plot's trajectory in its colour",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_BELL,
                    THE_DOOR,
                ],
                cellDrawings: { markdown: () => <ShowsTheHighlights /> },
                storyAnnotationsSelected: {
                    plot: { annotationCellId: "p2", passageId: null },
                },
            });

            const highlightsDrawn =
                document.querySelector<HTMLElement>(".test-highlights")!.dataset
                    .highlights!;
            Vitest.expect(JSON.parse(highlightsDrawn)).toEqual([
                {
                    startCharacterOffsetInCell: 9,
                    endCharacterOffsetInCell: 15,
                    highlightColor: 1,
                    emphasized: false,
                },
                {
                    startCharacterOffsetInCell: 0,
                    endCharacterOffsetInCell: 8,
                    highlightColor: 1,
                    emphasized: false,
                },
            ]);
        },
    );

    Vitest.it("emphasizes the passage selected", async () => {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("The door opens.", "m1"),
                THE_BELL,
                THE_DOOR,
            ],
            cellDrawings: { markdown: () => <ShowsTheHighlights /> },
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p2", passageId: "n2" },
            },
        });

        const highlightsDrawn =
            document.querySelector<HTMLElement>(".test-highlights")!.dataset
                .highlights!;
        Vitest.expect(JSON.parse(highlightsDrawn)).toEqual([
            {
                startCharacterOffsetInCell: 9,
                endCharacterOffsetInCell: 15,
                highlightColor: 1,
                emphasized: false,
            },
            {
                startCharacterOffsetInCell: 0,
                endCharacterOffsetInCell: 8,
                highlightColor: 1,
                emphasized: true,
            },
        ]);
    });

    function ClicksTheStoryText({ clickedAt }: { clickedAt: number }) {
        const storyTextClicked =
            AuthorFileEditorCell.useAuthorFileEditorCellStoryTextClicked();
        return (
            <button
                className="test-click-the-story-text"
                onClick={() => storyTextClicked(clickedAt)}
            />
        );
    }

    Vitest.it.each([
        {
            clicked: "inside the plot's first passage",
            clickedAt: 10,
            passageId: "n1",
        },
        {
            clicked: "inside the plot's second passage",
            clickedAt: 2,
            passageId: "n2",
        },
    ])(
        "selects the passage when the author clicks $clicked",
        async ({ clickedAt, passageId }) => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_BELL,
                    THE_DOOR,
                ],
                cellDrawings: {
                    markdown: () => (
                        <ClicksTheStoryText clickedAt={clickedAt} />
                    ),
                },
                storyAnnotationsSelected: {
                    plot: { annotationCellId: "p2", passageId: null },
                },
            });
            const storyText = document.querySelector(
                ".test-click-the-story-text",
            )!;

            await CanvasTestHarness.click(storyText);

            Vitest.expect([
                CanvasTestHarness.selectionShown(),
                CanvasTestHarness.posted,
            ]).toEqual([
                {
                    storyAnnotationsSelected: {
                        plot: { annotationCellId: "p2", passageId },
                    },
                    storyTextSelected: null,
                },
                [],
            ]);
        },
    );

    Vitest.it(
        "selects the passage of every annotation selected that the author clicks",
        async () => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    new SalientConceptCell.SalientConceptCell(
                        "Door",
                        [
                            new SalientConceptCell.SalientConceptReference(
                                "r1",
                                new StoryWordRange.StoryWordRange("m1", 0, 8),
                            ),
                        ],
                        "What she saw.",
                        false,
                        "k1",
                    ),
                    THE_BELL,
                    THE_DOOR,
                ],
                cellDrawings: {
                    markdown: () => <ClicksTheStoryText clickedAt={2} />,
                },
                storyAnnotationsSelected: {
                    "salient-concept": {
                        annotationCellId: "k1",
                        passageId: null,
                    },
                    plot: { annotationCellId: "p2", passageId: null },
                },
            });
            const storyText = document.querySelector(
                ".test-click-the-story-text",
            )!;

            await CanvasTestHarness.click(storyText);

            Vitest.expect([
                CanvasTestHarness.selectionShown(),
                CanvasTestHarness.posted,
            ]).toEqual([
                {
                    storyAnnotationsSelected: {
                        "salient-concept": {
                            annotationCellId: "k1",
                            passageId: "r1",
                        },
                        plot: { annotationCellId: "p2", passageId: "n2" },
                    },
                    storyTextSelected: null,
                },
                [],
            ]);
        },
    );

    Vitest.it.each<{
        clicked: string;
        storyAnnotationsSelected: Record<
            string,
            AuthorFileEditorSelectionFence.StoryAnnotationSelected
        >;
        clickedAt: number;
    }>([
        {
            clicked: "outside every passage of the plot",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p1", passageId: null },
            },
            clickedAt: 10,
        },
        {
            clicked: "with no plot selected",
            storyAnnotationsSelected: {},
            clickedAt: 10,
        },
    ])(
        "selects no passage when the author clicks $clicked",
        async ({ storyAnnotationsSelected, clickedAt }) => {
            await CanvasTestHarness.mountCanvas({
                cells: [
                    CanvasTestHarness.markdownCell("The door opens.", "m1"),
                    THE_BELL,
                    THE_DOOR,
                ],
                cellDrawings: {
                    markdown: () => (
                        <ClicksTheStoryText clickedAt={clickedAt} />
                    ),
                },
                storyAnnotationsSelected,
            });
            const storyText = document.querySelector(
                ".test-click-the-story-text",
            )!;

            await CanvasTestHarness.click(storyText);

            Vitest.expect(CanvasTestHarness.posted).toEqual([]);
        },
    );
});
