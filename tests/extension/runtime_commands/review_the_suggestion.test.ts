import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as ReviewTheSuggestion from "../../../extension/vscode_runtime/runtime_commands/review_the_suggestion";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const THE_STORY_WITH_TWO_SUGGESTIONS = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe(
    "ReviewTheSuggestionCommand — answers for the suggestion on one cell, and saves the story",
    () => {
        Vitest.it.each([
            [
                "accepting patches the cell with the suggestion's diff, and drops the suggestion",
                "accept",
                `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`,
            ],
            [
                "rejecting drops the suggestion, leaving the cell as it is",
                "reject",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`,
            ],
        ])("%s", async (_, verdict, expected) => {
            const session = OpenStory.openStory(THE_STORY_WITH_TWO_SUGGESTIONS);

            await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                cellId: "c1",
                verdict,
            }).invoke(session);

            Vitest.expect(Vscode.files.get(OpenStory.STORY_FILE)).toBe(
                expected,
            );
        });

        Vitest.it("tells the page the suggestions left", async () => {
            const session = OpenStory.openStory(THE_STORY_WITH_TWO_SUGGESTIONS);
            const messagesSent: unknown[] = [];
            const panel = {
                webview: {
                    postMessage: (message: unknown) => {
                        messagesSent.push(message);
                    },
                },
            };
            const webviewRenderStateSynchronizer =
                new WebviewRenderStateSynchronizer.WebviewRenderStateSynchronizer(
                    panel as never,
                );
            session.subscribeToDocument(webviewRenderStateSynchronizer);

            await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                cellId: "c1",
                verdict: "reject",
            }).invoke(session);

            Vitest.expect(messagesSent).toContainEqual({
                type: "setSuggestions",
                suggestions:
                    '<!-- suggestion: id="c2" -->\n<!-- change: text from="17" removed="" written=" twice" -->\n',
            });
        });

        Vitest.it(
            "sends the page the cell as it stands once its suggestion is rejected",
            async () => {
                const session = OpenStory.openStory(
                    THE_STORY_WITH_TWO_SUGGESTIONS,
                );
                const messagesSent: unknown[] = [];
                const panel = {
                    webview: {
                        postMessage: (message: unknown) => {
                            messagesSent.push(message);
                        },
                    },
                };
                const webviewRenderStateSynchronizer =
                    new WebviewRenderStateSynchronizer.WebviewRenderStateSynchronizer(
                        panel as never,
                    );
                session.subscribeToDocument(webviewRenderStateSynchronizer);

                await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize(
                    {
                        cellId: "c1",
                        verdict: "reject",
                    },
                ).invoke(session);

                Vitest.expect(messagesSent).toContainEqual({
                    type: "updateCells",
                    cells: [
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
                    ],
                    cellsThePageTyped: [],
                });
            },
        );

        Vitest.it(
            "sends the page every cell as its suggestion makes it",
            () => {
                const session = OpenStory.openStory(
                    THE_STORY_WITH_TWO_SUGGESTIONS,
                );
                const messagesSent: unknown[] = [];
                const panel = {
                    webview: {
                        postMessage: (message: unknown) => {
                            messagesSent.push(message);
                        },
                    },
                };
                const webviewRenderStateSynchronizer =
                    new WebviewRenderStateSynchronizer.WebviewRenderStateSynchronizer(
                        panel as never,
                    );

                session.subscribeToDocument(webviewRenderStateSynchronizer);

                Vitest.expect(messagesSent[0]).toEqual({
                    type: "setAllCells",
                    cells: [
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door at last.\n',
                        '<!-- cell: markdown id="c2" -->\n\nHe heard the bell twice.\n',
                    ],
                });
            },
        );

        Vitest.it(
            "brings the suggestion back when accepting it is undone, and accepts it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
                const edited = new Vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                const editsRecorded: { undo(): void; redo(): void }[] = [];
                edited.event((edit) => editsRecorded.push(edit));
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                    session,
                    edited as never,
                );
                session.subscribeToDiffs(undoTracker);
                const command =
                    ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                        cellId: "c1",
                        verdict: "accept",
                    });
                await command.invoke(session);

                editsRecorded[0].undo();
                await session.save(storyFile as never);
                const undone = Vscode.files.get("/stories/the_door.author");
                editsRecorded[0].redo();
                await session.save(storyFile as never);
                const redone = Vscode.files.get("/stories/the_door.author");

                Vitest.expect([undone, redone]).toEqual([
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                    `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                ]);
            },
        );

        Vitest.it(
            "brings the suggestion back when rejecting it is undone, and rejects it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                );
                const edited = new Vscode.EventEmitter<{
                    undo(): void;
                    redo(): void;
                }>();
                const editsRecorded: { undo(): void; redo(): void }[] = [];
                edited.event((edit) => editsRecorded.push(edit));
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
                    session,
                    edited as never,
                );
                session.subscribeToDiffs(undoTracker);
                const command =
                    ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                        cellId: "c1",
                        verdict: "reject",
                    });
                await command.invoke(session);

                editsRecorded[0].undo();
                await session.save(storyFile as never);
                const undone = Vscode.files.get("/stories/the_door.author");
                editsRecorded[0].redo();
                await session.save(storyFile as never);
                const redone = Vscode.files.get("/stories/the_door.author");

                Vitest.expect([undone, redone]).toEqual([
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                    `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`,
                ]);
            },
        );
    },
);
