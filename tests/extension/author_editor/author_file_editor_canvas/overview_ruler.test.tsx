import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { type StoryAnnotationSelected } from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import { MarkdownEditor } from "../../../../extension/webview/markdown/MarkdownEditor";
import { PlotCell, PlotEdge, PlotNode } from "authordoc/cells/plot_cell";
import {
    SalientConceptCell,
    SalientConceptReference,
} from "authordoc/cells/salient_concept_cell";
import { StoryWordRange } from "authordoc/cells/story_word_range";
import { markdownCell, mountCanvas } from "./canvas_test_harness";

describe("the overview ruler beside the story", () => {
    const MARKED =
        "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-0";
    const MARKED_DIMMED =
        "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-0";
    const WHERE_THE_WORDS_ARE_DRAWN: Record<string, DOMRect[]> = {
        "opens.": [{ left: 100, right: 150, top: 20, bottom: 38 } as DOMRect],
        "The door": [{ left: 0, right: 60, top: 0, bottom: 18 } as DOMRect],
        "He heard": [{ left: 10, right: 70, top: 300, bottom: 318 } as DOMRect],
    };

    afterEach(() => vi.restoreAllMocks());

    function storyDrawnTwiceAsTallAsTheRuler(): void {
        vi.spyOn(Range.prototype, "getClientRects").mockImplementation(
            function (this: Range) {
                const wordsDrawn = this.toString();
                return (WHERE_THE_WORDS_ARE_DRAWN[wordsDrawn] ??
                    []) as unknown as DOMRectList;
            },
        );
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
            left: 0,
            top: 0,
            width: 32,
            height: 500,
        } as DOMRect);
        vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
            1000,
        );
    }

    async function mountTheStoryOfTheDoor(
        storyAnnotationsSelected: Record<string, StoryAnnotationSelected>,
    ): Promise<void> {
        await mountCanvas({
            cells: [
                markdownCell("The door opens.", "m1"),
                markdownCell("He heard it.", "m2"),
                new SalientConceptCell(
                    "Hearing",
                    [
                        new SalientConceptReference(
                            "r1",
                            new StoryWordRange(0, 1),
                        ),
                        new SalientConceptReference(
                            "r2",
                            new StoryWordRange(3, 4),
                        ),
                    ],
                    "What he heard.",
                    false,
                    null,
                    "k1",
                ),
                new PlotCell(
                    "The door",
                    [
                        new PlotNode("n1", new StoryWordRange(2, 2)),
                        new PlotNode("n2", new StoryWordRange(0, 1)),
                        new PlotNode("n3", new StoryWordRange(3, 4)),
                    ],
                    [
                        new PlotEdge("e1", "n1", "n2"),
                        new PlotEdge("e2", "n2", "n3"),
                    ],
                    "The door opens to the bell.",
                    false,
                    null,
                    "p1",
                ),
                new PlotCell(
                    "In order",
                    [
                        new PlotNode("n1", new StoryWordRange(0, 1)),
                        new PlotNode("n2", new StoryWordRange(2, 2)),
                        new PlotNode("n3", new StoryWordRange(3, 4)),
                    ],
                    [
                        new PlotEdge("e1", "n1", "n2"),
                        new PlotEdge("e2", "n2", "n3"),
                    ],
                    "The door opens, then he hears it.",
                    false,
                    null,
                    "p2",
                ),
                new PlotCell(
                    "Told backwards",
                    [
                        new PlotNode("n1", new StoryWordRange(0, 1)),
                        new PlotNode("n2", new StoryWordRange(2, 2)),
                        new PlotNode("n3", new StoryWordRange(3, 4)),
                    ],
                    [new PlotEdge("e1", "n3", "n1")],
                    "He heard it before the door opened.",
                    false,
                    null,
                    "p3",
                ),
                new PlotCell(
                    "Knocked first",
                    [
                        new PlotNode(
                            "n0",
                            null,
                            "1.1",
                            "",
                            [],
                            "Someone knocks.",
                        ),
                        new PlotNode("n1", new StoryWordRange(0, 1)),
                        new PlotNode("n2", new StoryWordRange(2, 2)),
                        new PlotNode("n3", new StoryWordRange(3, 4)),
                    ],
                    [new PlotEdge("e1", "n1", "n3")],
                    "Someone knocks before the door opens.",
                    false,
                    null,
                    "p4",
                ),
            ],
            cellDrawings: {
                markdown: (cell) => (
                    <MarkdownEditor
                        cellId={cell.uniqueId}
                        markdown={cell.source}
                        onMarkdownCommitted={() => undefined}
                    />
                ),
            },
            storyAnnotationsSelected,
        });
    }

    function marksOnTheRuler(): (string | null)[][] {
        const marks = [
            ...document.querySelectorAll(
                ".author-file-editor-overview-ruler-mark",
            ),
        ];
        return marks.map((mark) => [
            mark.getAttribute("class"),
            mark.getAttribute("y"),
            mark.getAttribute("height"),
        ]);
    }

    function arrowsOnTheRuler(): (string | null)[] {
        const arrows = [
            ...document.querySelectorAll(
                ".author-file-editor-overview-ruler-arrow-line",
            ),
        ];
        return arrows.map((arrow) => arrow.getAttribute("d"));
    }

    it.each<{
        selected: string;
        storyAnnotationsSelected: Record<string, StoryAnnotationSelected>;
        marks: string[][];
        arrows: string[];
    }>([
        {
            selected: "nothing",
            storyAnnotationsSelected: {},
            marks: [],
            arrows: [],
        },
        {
            selected: "a concept",
            storyAnnotationsSelected: {
                "salient-concept": {
                    annotationCellId: "k1",
                    passageId: null,
                },
            },
            marks: [
                [MARKED, "0", "9"],
                [MARKED, "150", "9"],
            ],
            arrows: [],
        },
        {
            selected: "a concept and one of its examples",
            storyAnnotationsSelected: {
                "salient-concept": {
                    annotationCellId: "k1",
                    passageId: "r2",
                },
            },
            marks: [
                [MARKED_DIMMED, "0", "9"],
                [MARKED, "150", "9"],
            ],
            arrows: [],
        },
        {
            selected: "a plot",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p1", passageId: null },
            },
            marks: [
                [MARKED, "10", "9"],
                [MARKED, "0", "9"],
                [MARKED, "150", "9"],
            ],
            arrows: [],
        },
        {
            selected: "the first passage of a plot",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p1", passageId: "n1" },
            },
            marks: [
                [MARKED, "10", "9"],
                [MARKED_DIMMED, "0", "9"],
                [MARKED_DIMMED, "150", "9"],
            ],
            arrows: ["M 16 16.75 H 22 V 2.25 H 16"],
        },
        {
            selected: "the second passage of a plot",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p1", passageId: "n2" },
            },
            marks: [
                [MARKED_DIMMED, "10", "9"],
                [MARKED, "0", "9"],
                [MARKED_DIMMED, "150", "9"],
            ],
            arrows: [
                "M 16 16.75 H 22 V 2.25 H 16",
                "M 16 6.75 H 28 V 152.25 H 16",
            ],
        },
        {
            selected: "the middle passage of a plot told in order",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p2", passageId: "n2" },
            },
            marks: [
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-1",
                    "0",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-1",
                    "10",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-1",
                    "150",
                    "9",
                ],
            ],
            arrows: [
                "M 16 6.75 H 22 V 12.25 H 16",
                "M 16 16.75 H 22 V 152.25 H 16",
            ],
        },
        {
            selected: "the last passage of a plot",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p1", passageId: "n3" },
            },
            marks: [
                [MARKED_DIMMED, "10", "9"],
                [MARKED_DIMMED, "0", "9"],
                [MARKED, "150", "9"],
            ],
            arrows: ["M 16 6.75 H 22 V 152.25 H 16"],
        },
        {
            selected: "the passage of a plot that leads back to an earlier one",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p3", passageId: "n3" },
            },
            marks: [
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-2",
                    "0",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-2",
                    "10",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-2",
                    "150",
                    "9",
                ],
            ],
            arrows: ["M 16 156.75 H 22 V 2.25 H 16"],
        },
        {
            selected: "the passage of a plot that nothing connects",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p3", passageId: "n2" },
            },
            marks: [
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-2",
                    "0",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-2",
                    "10",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-2",
                    "150",
                    "9",
                ],
            ],
            arrows: [],
        },
        {
            selected:
                "a passage of a plot with an event the story does not tell",
            storyAnnotationsSelected: {
                plot: { annotationCellId: "p4", passageId: "n1" },
            },
            marks: [
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-3",
                    "0",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-3",
                    "10",
                    "9",
                ],
                [
                    "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-3",
                    "150",
                    "9",
                ],
            ],
            arrows: ["M 16 6.75 H 22 V 152.25 H 16"],
        },
        {
            selected: "a concept and a passage of a plot",
            storyAnnotationsSelected: {
                "salient-concept": {
                    annotationCellId: "k1",
                    passageId: null,
                },
                plot: { annotationCellId: "p1", passageId: "n2" },
            },
            marks: [
                [MARKED, "0", "9"],
                [MARKED, "150", "9"],
                [MARKED_DIMMED, "10", "9"],
                [MARKED, "0", "9"],
                [MARKED_DIMMED, "150", "9"],
            ],
            arrows: [
                "M 16 16.75 H 22 V 2.25 H 16",
                "M 16 6.75 H 28 V 152.25 H 16",
            ],
        },
    ])(
        "marks the passages, and points along a plot's trajectory, when $selected is selected",
        async ({ storyAnnotationsSelected, marks, arrows }) => {
            storyDrawnTwiceAsTallAsTheRuler();

            await mountTheStoryOfTheDoor(storyAnnotationsSelected);

            expect(marksOnTheRuler()).toEqual(marks);
            expect(arrowsOnTheRuler()).toEqual(arrows);
        },
    );

    function areaInViewOnTheRuler(): (string | null)[] {
        const areaInView = document.querySelector(
            ".author-file-editor-overview-ruler-area-in-view",
        )!;
        return [
            areaInView.getAttribute("y"),
            areaInView.getAttribute("height"),
        ];
    }

    it("shows the part of the story in view", async () => {
        storyDrawnTwiceAsTallAsTheRuler();
        vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockReturnValue(
            200,
        );
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
            400,
        );

        await mountTheStoryOfTheDoor({});

        expect(areaInViewOnTheRuler()).toEqual(["100", "200"]);
    });

    it("follows the story as the author scrolls it", async () => {
        storyDrawnTwiceAsTallAsTheRuler();
        const scrolledTo = vi
            .spyOn(HTMLElement.prototype, "scrollTop", "get")
            .mockReturnValue(0);
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
            400,
        );
        await mountTheStoryOfTheDoor({});
        const story = document.querySelector(
            ".author-file-editor-manuscript-pane > ul",
        )!;

        scrolledTo.mockReturnValue(600);
        await act(async () => {
            story.dispatchEvent(new Event("scroll"));
        });

        expect(areaInViewOnTheRuler()).toEqual(["300", "200"]);
    });
});
