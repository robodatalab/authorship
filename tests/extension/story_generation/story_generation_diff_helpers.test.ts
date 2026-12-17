import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Diff from "authordoc/diff";
import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationDiffHelpers from "../../../extension/vscode_runtime/story_generation/story_generation_diff_helpers";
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

        const suggestion = StoryGenerationDiffHelpers.diffAsSuggestion(
            textChanged,
            documentSentToTheJob,
        );

        const documentWithTheSuggestion =
            suggestion.apply(documentSentToTheJob);
        Vitest.expect(documentWithTheSuggestion.serialize())
            .toBe(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the red door.
`);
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

        const suggestion = StoryGenerationDiffHelpers.diffAsSuggestion(
            cellAdded,
            documentSentToTheJob,
        );

        const documentWithTheSuggestion =
            suggestion.apply(documentSentToTheJob);
        Vitest.expect(documentWithTheSuggestion.serialize())
            .toBe(String.raw`<!-- cell: markdown id="k1" suggestion="<!-- cell: markdown id=\"k1\" --\>" -->

A door.

<!-- cell: markdown id="c1" -->

She saw the door.
`);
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

        const suggestion = StoryGenerationDiffHelpers.diffAsSuggestion(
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
            StoryGenerationDiffHelpers.listProposedCellIds(jobResults);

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
        const cellRemovalCheck =
            new StoryGenerationDiffHelpers.CellRemovalCheck("c2");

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
        const cellRemovalCheck =
            new StoryGenerationDiffHelpers.CellRemovalCheck("c1");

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
            new StoryGenerationDiffHelpers.WorkflowCancellationListener(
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
                new StoryGenerationDiffHelpers.WorkflowCancellationListener(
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
