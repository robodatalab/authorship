import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationProgressCell from "../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as OpenStory from "../runtime_commands/open_story";

const STORY_BEING_GENERATED = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`;

const STORY_WITHOUT_A_PROGRESS_CELL = `<!-- cell: markdown id="c1" -->

She saw the door.
`;

Vitest.beforeEach(() => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});
Vitest.afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

Vitest.describe("StoryGenerationWorkflow.stop", () => {
    Vitest.it("marks its progress cell finished", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);

        const progressCell = session.document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
        Vitest.expect(progressCell.isFinished).toBe(true);
    });

    Vitest.it("shows the session's listeners the change it made", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        const onDiff = vi.fn();
        session.subscribeToDiffs({
            onAttached: () => undefined,
            onDiff,
            onDetached: () => undefined,
        });

        workflow?.stop(session);

        const [, documentBefore] = onDiff.mock.calls[0];
        const storyBeforeTheChange = Storydoc.Document.deserialize(
            STORY_BEING_GENERATED,
        );
        Vitest.expect(documentBefore.cells).toEqual(storyBeforeTheChange.cells);
    });

    Vitest.it("unregisters it from the session", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);

        Vitest.expect(
            session.getManager(StoryGenerationWorkflow.StoryGenerationWorkflow),
        ).toBeNull();
    });

    Vitest.it("keeps what the author changed in its progress cell", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" folded="true" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`),
        );

        workflow?.stop(session);

        const progressCell = session.document.cellWithId(
            "g1",
        ) as StoryGenerationProgressCell.StoryGenerationProgressCell;
        Vitest.expect(progressCell.getFolded()).toBe(true);
    });
});

Vitest.describe(
    "StoryGenerationWorkflow — when its progress cell is deleted",
    () => {
        Vitest.it("unregisters from the session", () => {
            const session = OpenStory.openStory(STORY_BEING_GENERATED);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(STORY_WITHOUT_A_PROGRESS_CELL),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        });

        Vitest.it("lets the session's other listeners see the deletion", () => {
            const session = OpenStory.openStory(STORY_BEING_GENERATED);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const onDiff = vi.fn();
            session.subscribeToDiffs({
                onAttached: () => undefined,
                onDiff,
                onDetached: () => undefined,
            });

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(STORY_WITHOUT_A_PROGRESS_CELL),
            );

            Vitest.expect(onDiff).toHaveBeenCalledTimes(1);
        });
    },
);

Vitest.describe("StoryGenerationWorkflow — leaves the session", () => {
    Vitest.it("when the session ends", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.dispose();

        Vitest.expect(
            session.getManager(StoryGenerationWorkflow.StoryGenerationWorkflow),
        ).toBeNull();
    });

    Vitest.it("never when the author only writes or folds cells", () => {
        const session = OpenStory.openStory(STORY_BEING_GENERATED);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const onDetached = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "onDetached",
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She opened the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" folded="true" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`),
        );

        Vitest.expect(onDetached).not.toHaveBeenCalled();
    });
});
