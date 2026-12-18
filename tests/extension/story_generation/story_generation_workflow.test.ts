import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationProgressCell from "../../../extension/vscode_runtime/story_generation/story_generation_progress_cell";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";

Vitest.describe("StoryGenerationWorkflow.stop", () => {
    Vitest.beforeEach(() => {
        vi.stubGlobal("fetch", () => new Promise(() => undefined));
    });
    Vitest.afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    Vitest.it("marks its progress cell finished", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
        );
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

    Vitest.it("unregisters it from the session", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
        );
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
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
        );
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
        Vitest.beforeEach(() => {
            vi.stubGlobal("fetch", () => new Promise(() => undefined));
        });
        Vitest.afterEach(() => {
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        });

        Vitest.it("unregisters from the session", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
            );
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.
`),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).toBeNull();
        });
    },
);

Vitest.describe("StoryGenerationWorkflow — leaves the session", () => {
    Vitest.beforeEach(() => {
        vi.stubGlobal("fetch", () => new Promise(() => undefined));
    });
    Vitest.afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    Vitest.it("when the session ends", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.dispose();

        Vitest.expect(
            session.getManager(StoryGenerationWorkflow.StoryGenerationWorkflow),
        ).toBeNull();
    });

    Vitest.it("never when the author only writes or folds cells", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: False
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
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

        const workflowAfter = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        Vitest.expect(workflowAfter).not.toBeNull();
        Vitest.expect(workflowAfter).toBe(workflow);
    });

    Vitest.it("never when the author deletes another cell", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document
                .deserialize(`<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: False
`),
        );

        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        Vitest.expect(workflow).not.toBeNull();
    });
});
