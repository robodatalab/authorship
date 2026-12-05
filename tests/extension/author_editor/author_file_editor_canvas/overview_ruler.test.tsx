import * as Vitest from "vitest";
import { vi } from "vitest";
import * as React from "react";
import type * as AuthorFileEditorSelectionFence from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import * as MarkdownEditor from "../../../../extension/webview/markdown/MarkdownEditor";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as CanvasTestHarness from "./canvas_test_harness";

Vitest.describe("the overview ruler beside the story", () => {
    const MARKED =
        "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-color-0";
    const MARKED_DIMMED =
        "author-file-editor-overview-ruler-mark author-file-editor-overview-ruler-mark-dimmed author-file-editor-overview-ruler-color-0";
    const WHERE_THE_WORDS_ARE_DRAWN: Record<string, DOMRect[]> = {
        "opens.": [{ left: 100, right: 150, top: 20, bottom: 38 } as DOMRect],
        "The door": [{ left: 0, right: 60, top: 0, bottom: 18 } as DOMRect],
        "He heard": [{ left: 10, right: 70, top: 300, bottom: 318 } as DOMRect],
    };

    Vitest.afterEach(() => vi.restoreAllMocks());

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
        storyAnnotationsSelected: Record<
            string,
            AuthorFileEditorSelectionFence.StoryAnnotationSelected
        >,
    ): Promise<void> {
        await CanvasTestHarness.mountCanvas({
            cells: [
                CanvasTestHarness.markdownCell("The door opens.", "m1"),
                CanvasTestHarness.markdownCell("He heard it.", "m2"),
                new SalientConceptCell.SalientConceptCell(
                    "Hearing",
                    [
                        new SalientConceptCell.SalientConceptReference(
                            "r1",
                            new StoryWordRange.StoryWordRange("m1", 0, 8),
                        ),
                        new SalientConceptCell.SalientConceptReference(
                            "r2",
                            new StoryWordRange.StoryWordRange("m2", 0, 8),
                        ),
                    ],
                    "What he heard.",
                    false,
                    "k1",
                ),
                new PlotCell.PlotCell(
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
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("m2", 0, 8),
                        ),
                    ],
                    [
                        new PlotCell.PlotEdge("e1", "n1", "n2"),
                        new PlotCell.PlotEdge("e2", "n2", "n3"),
                    ],
                    "The door opens to the bell.",
                    false,
                    "p1",
                ),
                new PlotCell.PlotCell(
                    "In order",
                    [
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("m1", 0, 8),
                        ),
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("m1", 9, 15),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("m2", 0, 8),
                        ),
                    ],
                    [
                        new PlotCell.PlotEdge("e1", "n1", "n2"),
                        new PlotCell.PlotEdge("e2", "n2", "n3"),
                    ],
                    "The door opens, then he hears it.",
                    false,
                    "p2",
                ),
                new PlotCell.PlotCell(
                    "Told backwards",
                    [
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("m1", 0, 8),
                        ),
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("m1", 9, 15),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("m2", 0, 8),
                        ),
                    ],
                    [new PlotCell.PlotEdge("e1", "n3", "n1")],
                    "He heard it before the door opened.",
                    false,
                    "p3",
                ),
                new PlotCell.PlotCell(
                    "Knocked first",
                    [
                        new PlotCell.PlotNode(
                            "n0",
                            null,
                            "1.1",
                            "",
                            [],
                            "Someone knocks.",
                        ),
                        new PlotCell.PlotNode(
                            "n1",
                            new StoryWordRange.StoryWordRange("m1", 0, 8),
                        ),
                        new PlotCell.PlotNode(
                            "n2",
                            new StoryWordRange.StoryWordRange("m1", 9, 15),
                        ),
                        new PlotCell.PlotNode(
                            "n3",
                            new StoryWordRange.StoryWordRange("m2", 0, 8),
                        ),
                    ],
                    [new PlotCell.PlotEdge("e1", "n1", "n3")],
                    "Someone knocks before the door opens.",
                    false,
                    "p4",
                ),
            ],
            cellDrawings: {
                markdown: (cell) => {
                    const markdownCell = cell as MarkdownCell.MarkdownCell;
                    return (
                        <MarkdownEditor.MarkdownEditor
                            cellId={markdownCell.uniqueId}
                            markdown={markdownCell.markdownText}
                            onMarkdownCommitted={() => undefined}
                        />
                    );
                },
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

    Vitest.it.each<{
        selected: string;
        storyAnnotationsSelected: Record<
            string,
            AuthorFileEditorSelectionFence.StoryAnnotationSelected
        >;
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

            Vitest.expect(marksOnTheRuler()).toEqual(marks);
            Vitest.expect(arrowsOnTheRuler()).toEqual(arrows);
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

    Vitest.it("shows the part of the story in view", async () => {
        storyDrawnTwiceAsTallAsTheRuler();
        vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockReturnValue(
            200,
        );
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
            400,
        );

        await mountTheStoryOfTheDoor({});

        Vitest.expect(areaInViewOnTheRuler()).toEqual(["100", "200"]);
    });

    Vitest.it("follows the story as the author scrolls it", async () => {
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
        await React.act(async () => {
            story.dispatchEvent(new Event("scroll"));
        });

        Vitest.expect(areaInViewOnTheRuler()).toEqual(["300", "200"]);
    });
});
