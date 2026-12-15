import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as StoryGenerationInitializer from "../../../extension/vscode_runtime/story_generation/story_generation_initializer";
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

        Vitest.expect(session.document.serialize())
            .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: True
`);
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
        Vitest.expect(documentBefore.serialize()).toBe(STORY_BEING_GENERATED);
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

        Vitest.expect(session.document.serialize())
            .toBe(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: GeneratedDocumentCheckpoint id="g1" folded="true" -->

stage: concepts: True
stage: plots: False
stage: mesh: False
stage: scenes: False
stage: choices: False
stage: validity: False
finished: True
`);
    });
});
