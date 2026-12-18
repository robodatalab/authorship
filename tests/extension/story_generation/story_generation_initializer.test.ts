import * as Vitest from "vitest";
import { vi } from "vitest";
import * as vscode from "vscode";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
import * as StoryGenerationWorkflow from "../../../extension/vscode_runtime/story_generation/story_generation_workflow";

Vitest.describe(
    "StoryGenerationInitializer — gives the session a workflow",
    () => {
        Vitest.beforeEach(() => {
            vi.stubGlobal("fetch", () => new Promise(() => undefined));
        });
        Vitest.afterEach(() => {
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        });

        Vitest.it("when a document with a progress cell is opened", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`,
            );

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
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`),
            );

            Vitest.expect(
                session.getManager(
                    StoryGenerationWorkflow.StoryGenerationWorkflow,
                ),
            ).not.toBeNull();
        });

        Vitest.it("never without a progress cell", () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );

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
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True
`,
            );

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
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`,
            );
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflowBefore = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.
`),
            );
            session.modifyDocument(() =>
                Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`),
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
    Vitest.beforeEach(() => {
        vi.stubGlobal("fetch", () => new Promise(() => undefined));
    });
    Vitest.afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    Vitest.it("only once while the progress cell moves on", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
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

        const workflowAfter = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        Vitest.expect(workflowAfter).not.toBeNull();
        Vitest.expect(workflowAfter).toBe(workflow);
    });

    Vitest.it("for the first unfinished progress cell", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True

<!-- cell: GeneratedDocumentCheckpoint id="g2" -->

<!-- cell: GeneratedDocumentCheckpoint id="g3" -->
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );
        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );

        Vitest.expect(workflow?.progressCellId).toBe("g2");
    });

    Vitest.it(
        "for the next unfinished progress cell once the one before is stopped",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

<!-- cell: GeneratedDocumentCheckpoint id="g2" -->
`,
            );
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
            Vitest.expect(nextWorkflow?.progressCellId).toBe("g2");
        },
    );

    Vitest.it(
        "again once a stopped progress cell is no longer finished",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`,
            );
            session.subscribeToDocument(
                new StoryGenerationInitializer.StoryGenerationInitializer(),
            );
            const workflow = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );
            workflow?.stop(session);

            session.modifyDocument(() =>
                Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
`),
            );

            const workflowStartedAgain = session.getManager(
                StoryGenerationWorkflow.StoryGenerationWorkflow,
            );
            Vitest.expect(workflowStartedAgain?.progressCellId).toBe("g1");
        },
    );

    Vitest.it("never while the progress cell is gone", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->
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
        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She opened the door.
`),
        );

        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        Vitest.expect(workflow).toBeNull();
    });

    Vitest.it("for the progress cell after a finished one", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True
`,
        );
        session.subscribeToDocument(
            new StoryGenerationInitializer.StoryGenerationInitializer(),
        );

        session.modifyDocument(() =>
            Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

finished: True

<!-- cell: GeneratedDocumentCheckpoint id="g2" -->
`),
        );

        const workflow = session.getManager(
            StoryGenerationWorkflow.StoryGenerationWorkflow,
        );
        Vitest.expect(workflow?.progressCellId).toBe("g2");
    });
});
