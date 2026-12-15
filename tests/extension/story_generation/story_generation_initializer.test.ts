import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";
import * as OpenStory from "../runtime_commands/open_story";

const WITHOUT_A_PROGRESS_CELL = `<!-- cell: markdown id="c1" -->

She saw the door.
`;

const WITH_A_PROGRESS_CELL = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`;

const WITH_A_FINISHED_PROGRESS_CELL = `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True
`;

Vitest.beforeEach(() => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
});
Vitest.afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

Vitest.describe(
    "StoryGenerationInitializer — gives the session a workflow",
    () => {
        Vitest.it("when a document with a progress cell is opened", () => {
            const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).not.toBeNull();
        });

        Vitest.it("when a progress cell is added", () => {
            const session = OpenStory.openStory(WITHOUT_A_PROGRESS_CELL);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(WITH_A_PROGRESS_CELL),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).not.toBeNull();
        });

        Vitest.it("never without a progress cell", () => {
            const session = OpenStory.openStory(WITHOUT_A_PROGRESS_CELL);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        });

        Vitest.it("never with a finished progress cell", () => {
            const session = OpenStory.openStory(WITH_A_FINISHED_PROGRESS_CELL);

            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        });

        Vitest.it("and a new one when the progress cell comes back", () => {
            const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflowBefore = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(WITHOUT_A_PROGRESS_CELL),
            );
            session.modifyDocument(() =>
                Storydoc.Document.deserialize(WITH_A_PROGRESS_CELL),
            );

            const workflowAfter = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );
            Vitest.expect(workflowAfter).not.toBeNull();
            Vitest.expect(workflowAfter).not.toBe(workflowBefore);
        });
    },
);

Vitest.describe("StoryGenerationInitializer — starts the workflow", () => {
    Vitest.it("when a document with a progress cell is opened", () => {
        const start = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "start",
        );
        const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);

        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        Vitest.expect(start).toHaveBeenCalledTimes(1);
    });

    Vitest.it("when a progress cell is added", () => {
        const start = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "start",
        );
        const session = OpenStory.openStory(WITHOUT_A_PROGRESS_CELL);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(WITH_A_PROGRESS_CELL),
        );

        Vitest.expect(start).toHaveBeenCalledTimes(1);
    });

    Vitest.it("only once while the progress cell moves on", () => {
        const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const onDetached = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "onDetached",
        );
        const start = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "start",
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(
                `<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
            ),
        );

        Vitest.expect(start).not.toHaveBeenCalled();
        Vitest.expect(onDetached).not.toHaveBeenCalled();
    });

    Vitest.it("for the first unfinished progress cell", () => {
        const session = OpenStory.openStory(`${WITH_A_FINISHED_PROGRESS_CELL}
<!-- cell: GeneratedDocumentCheckpoint id="g2" -->

<!-- cell: GeneratedDocumentCheckpoint id="g3" -->
`);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        workflow?.stop(session);

        Vitest.expect(session.document.serialize())
            .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True

<!-- cell: GeneratedDocumentCheckpoint id="g2" -->

finished: True

<!-- cell: GeneratedDocumentCheckpoint id="g3" -->

finished: False
`);
    });

    Vitest.it(
        "for the next unfinished progress cell once the one before is stopped",
        () => {
            const session = OpenStory.openStory(`${WITH_A_PROGRESS_CELL}
<!-- cell: GeneratedDocumentCheckpoint id="g2" -->
`);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflow = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );

            workflow?.stop(session);

            const nextWorkflow = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );
            Vitest.expect(nextWorkflow?.progressCell.uniqueId).toBe("g2");
        },
    );

    Vitest.it(
        "again once a stopped progress cell is no longer finished",
        () => {
            const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflow = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );
            workflow?.stop(session);
            const start = vi.spyOn(
                StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
                "start",
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(WITH_A_PROGRESS_CELL),
            );

            Vitest.expect(start).toHaveBeenCalledTimes(1);
        },
    );

    Vitest.it("never while the progress cell is gone", () => {
        const session = OpenStory.openStory(WITH_A_PROGRESS_CELL);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const start = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "start",
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(WITHOUT_A_PROGRESS_CELL),
        );
        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She opened the door.
`),
        );

        Vitest.expect(start).not.toHaveBeenCalled();
    });

    Vitest.it("for the progress cell after a finished one", () => {
        const start = vi.spyOn(
            StoryGenerationWorkflow.StoryGenerationWorkflow.prototype,
            "start",
        );
        const session = OpenStory.openStory(WITH_A_FINISHED_PROGRESS_CELL);
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`${WITH_A_FINISHED_PROGRESS_CELL}
<!-- cell: GeneratedDocumentCheckpoint id="g2" -->
`),
        );

        Vitest.expect(start).toHaveBeenCalledTimes(1);
    });
});
