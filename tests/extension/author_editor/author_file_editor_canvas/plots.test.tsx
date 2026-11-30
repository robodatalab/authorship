import { describe, expect, it } from "vitest";
import {
    useAuthorFileEditorCellStoryTextClicked,
    useAuthorFileEditorCellStoryTextHighlights,
} from "../../../../extension/webview/author_editor/AuthorFileEditorCell";
import { type StoryAnnotationSelected } from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import { PlotCell, PlotNode } from "authordoc/cells/plot_cell";
import {
    SalientConceptCell,
    SalientConceptReference,
} from "authordoc/cells/salient_concept_cell";
import { StoryWordRange } from "authordoc/cells/story_word_range";
import {
    markdownCell,
    selectionShown,
    mountCanvas,
    click,
    posted,
} from "./canvas_test_harness";

describe("the plots the story weaves", () => {
    const THE_BELL = new PlotCell(
        "The bell",
        [new PlotNode("n1", new StoryWordRange(0, 0))],
        [],
        "He hears the bell.",
        false,
        null,
        "p1",
    );
    const THE_DOOR = new PlotCell(
        "The door",
        [
            new PlotNode("n1", new StoryWordRange(2, 2)),
            new PlotNode("n2", new StoryWordRange(0, 1)),
        ],
        [],
        "She opens the door.",
        false,
        null,
        "p2",
    );

    function ShowsTheHighlights() {
        const storyTextHighlights =
            useAuthorFileEditorCellStoryTextHighlights();
        return (
            <div
                className="test-highlights"
                data-highlights={JSON.stringify(storyTextHighlights ?? [])}
            />
        );
    }

    it("highlights none of the words until a plot is selected", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_BELL, THE_DOOR],
            cellDrawings: { markdown: () => <ShowsTheHighlights /> },
        });

        const highlightsDrawn =
            document.querySelector<HTMLElement>(".test-highlights")!.dataset
                .highlights!;
        expect(JSON.parse(highlightsDrawn)).toEqual([]);
    });

    it("highlights every span of the selected plot's trajectory in its colour", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_BELL, THE_DOOR],
            cellDrawings: { markdown: () => <ShowsTheHighlights /> },
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p2", passageId: null },
            },
        });

        const highlightsDrawn =
            document.querySelector<HTMLElement>(".test-highlights")!.dataset
                .highlights!;
        expect(JSON.parse(highlightsDrawn)).toEqual([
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
    });

    it("emphasizes the passage selected", async () => {
        await mountCanvas({
            cells: [markdownCell("The door opens.", "m1"), THE_BELL, THE_DOOR],
            cellDrawings: { markdown: () => <ShowsTheHighlights /> },
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p2", passageId: "n2" },
            },
        });

        const highlightsDrawn =
            document.querySelector<HTMLElement>(".test-highlights")!.dataset
                .highlights!;
        expect(JSON.parse(highlightsDrawn)).toEqual([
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
        const storyTextClicked = useAuthorFileEditorCellStoryTextClicked();
        return (
            <button
                className="test-click-the-story-text"
                onClick={() => storyTextClicked(clickedAt)}
            />
        );
    }

    it.each([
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
            await mountCanvas({
                cells: [
                    markdownCell("The door opens.", "m1"),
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

            await click(storyText);

            expect([selectionShown(), posted]).toEqual([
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

    it("selects the passage of every annotation selected that the author clicks", async () => {
        await mountCanvas({
            cells: [
                markdownCell("The door opens.", "m1"),
                new SalientConceptCell(
                    "Door",
                    [
                        new SalientConceptReference(
                            "r1",
                            new StoryWordRange(0, 1),
                        ),
                    ],
                    "What she saw.",
                    false,
                    null,
                    "k1",
                ),
                THE_BELL,
                THE_DOOR,
            ],
            cellDrawings: {
                markdown: () => <ClicksTheStoryText clickedAt={2} />,
            },
            storyAnnotationsSelected: {
                "salient-concept": { annotationCellId: "k1", passageId: null },
                plot: { annotationCellId: "p2", passageId: null },
            },
        });
        const storyText = document.querySelector(".test-click-the-story-text")!;

        await click(storyText);

        expect([selectionShown(), posted]).toEqual([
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
    });

    it.each<{
        clicked: string;
        storyAnnotationsSelected: Record<string, StoryAnnotationSelected>;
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
            await mountCanvas({
                cells: [
                    markdownCell("The door opens.", "m1"),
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

            await click(storyText);

            expect(posted).toEqual([]);
        },
    );
});
