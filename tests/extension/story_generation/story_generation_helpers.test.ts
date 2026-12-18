import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as StoryGenerationHelpers from "../../../extension/vscode_runtime/story_generation/story_generation_helpers";
import * as OpenStory from "../runtime_commands/open_story";

const THE_DOOR = `<!-- cell: markdown id="c1" -->

She saw the door.
`;

const THE_DOOR_AND_THE_BELL = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`;

const THE_DOOR_AND_THE_PROGRESS = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`;

Vitest.describe("diffAsSuggestion", () => {
    Vitest.it("suggests the text the job wrote into a cell", () => {
        const documentSentToTheJob = Storydoc.Document.deserialize(THE_DOOR);
        const documentReturnedByTheJob = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="c1" -->

She saw the red door.
`,
        );
        const jobResults = Diff.AuthorDocDiff.diff(
            documentSentToTheJob,
            documentReturnedByTheJob,
        );
        const [textChanged] = jobResults.changes;

        const suggestion = StoryGenerationHelpers.diffAsSuggestion(
            textChanged,
            documentSentToTheJob,
        );

        const documentWithTheSuggestion =
            suggestion.apply(documentSentToTheJob);
        const suggestedDoor = new MarkdownCell.MarkdownCell(
            "She saw the door.",
            false,
            "c1",
        );
        suggestedDoor.startSuggestion();
        suggestedDoor.setMarkdownText("She saw the red door.");
        Vitest.expect(documentWithTheSuggestion.cells).toEqual([suggestedDoor]);
    });

    Vitest.it("suggests a cell the job added, where the job put it", () => {
        const documentSentToTheJob = Storydoc.Document.deserialize(THE_DOOR);
        const documentReturnedByTheJob = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="k1" -->

A door.

<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const jobResults = Diff.AuthorDocDiff.diff(
            documentSentToTheJob,
            documentReturnedByTheJob,
        );
        const [cellAdded] = jobResults.changes;

        const suggestion = StoryGenerationHelpers.diffAsSuggestion(
            cellAdded,
            documentSentToTheJob,
        );

        const documentWithTheSuggestion =
            suggestion.apply(documentSentToTheJob);
        const suggestedCell = new MarkdownCell.MarkdownCell("", false, "k1");
        suggestedCell.startSuggestion();
        suggestedCell.setMarkdownText("A door.");
        const door = new MarkdownCell.MarkdownCell(
            "She saw the door.",
            false,
            "c1",
        );
        Vitest.expect(documentWithTheSuggestion.cells).toEqual([
            suggestedCell,
            door,
        ]);
    });

    Vitest.it("suggests nothing for a cell the job removed", () => {
        const documentSentToTheJob = Storydoc.Document.deserialize(
            THE_DOOR_AND_THE_BELL,
        );
        const documentReturnedByTheJob =
            Storydoc.Document.deserialize(THE_DOOR);
        const jobResults = Diff.AuthorDocDiff.diff(
            documentSentToTheJob,
            documentReturnedByTheJob,
        );
        const [cellRemoved] = jobResults.changes;

        const suggestion = StoryGenerationHelpers.diffAsSuggestion(
            cellRemoved,
            documentSentToTheJob,
        );

        Vitest.expect(suggestion.isEmpty()).toBe(true);
    });
});

Vitest.describe("listProposedCellIds", () => {
    Vitest.it("lists the cells the job added or wrote into", () => {
        const documentSentToTheJob = Storydoc.Document.deserialize(
            THE_DOOR_AND_THE_BELL,
        );
        const documentReturnedByTheJob = Storydoc.Document.deserialize(
            `<!-- cell: markdown id="k1" -->

A door.

<!-- cell: markdown id="c1" -->

She saw the red door.
`,
        );
        const jobResults = Diff.AuthorDocDiff.diff(
            documentSentToTheJob,
            documentReturnedByTheJob,
        );

        const proposedCellIds =
            StoryGenerationHelpers.listProposedCellIds(jobResults);

        Vitest.expect(proposedCellIds).toEqual(["k1", "c1"]);
    });
});

Vitest.describe("CellRemovalCheck", () => {
    Vitest.it("finds the removal of its cell", () => {
        const documentBefore = Storydoc.Document.deserialize(
            THE_DOOR_AND_THE_BELL,
        );
        const documentAfter = Storydoc.Document.deserialize(THE_DOOR);
        const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);
        const [cellRemoved] = diff.changes;
        const cellRemovalCheck = new StoryGenerationHelpers.CellRemovalCheck(
            "c2",
        );

        const isCellRemoved = cellRemoved.accept(cellRemovalCheck);

        Vitest.expect(isCellRemoved).toBe(true);
    });

    Vitest.it("ignores the removal of another cell", () => {
        const documentBefore = Storydoc.Document.deserialize(
            THE_DOOR_AND_THE_BELL,
        );
        const documentAfter = Storydoc.Document.deserialize(THE_DOOR);
        const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);
        const [cellRemoved] = diff.changes;
        const cellRemovalCheck = new StoryGenerationHelpers.CellRemovalCheck(
            "c1",
        );

        const isCellRemoved = cellRemoved.accept(cellRemovalCheck);

        Vitest.expect(isCellRemoved).toBe(false);
    });
});

Vitest.describe("WorkflowCancellationListener", () => {
    Vitest.it("stops the workflow once its progress cell is removed", () => {
        const session = OpenStory.openStory(THE_DOOR_AND_THE_PROGRESS);
        const stop = vi.fn();
        const workflow = { progressCellId: "g1", stop };
        const cancellationListener =
            new StoryGenerationHelpers.WorkflowCancellationListener(
                workflow as never,
            );
        const documentBefore = Storydoc.Document.deserialize(
            THE_DOOR_AND_THE_PROGRESS,
        );
        const documentAfter = Storydoc.Document.deserialize(THE_DOOR);
        const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);

        cancellationListener.onDiff(session, documentBefore, diff);

        Vitest.expect(stop).toHaveBeenCalledWith(session);
    });

    Vitest.it(
        "leaves the workflow running once another cell is removed",
        () => {
            const session = OpenStory.openStory(THE_DOOR_AND_THE_BELL);
            const stop = vi.fn();
            const workflow = { progressCellId: "g1", stop };
            const cancellationListener =
                new StoryGenerationHelpers.WorkflowCancellationListener(
                    workflow as never,
                );
            const documentBefore = Storydoc.Document.deserialize(
                THE_DOOR_AND_THE_BELL,
            );
            const documentAfter = Storydoc.Document.deserialize(THE_DOOR);
            const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);

            cancellationListener.onDiff(session, documentBefore, diff);

            Vitest.expect(stop).not.toHaveBeenCalled();
        },
    );
});
