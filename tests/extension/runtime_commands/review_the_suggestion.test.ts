import * as Vitest from "vitest";
import { vi } from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as ReviewTheSuggestion from "../../../extension/vscode_runtime/runtime_commands/review_the_suggestion";
import * as SetAllCells from "../../../extension/vscode_runtime/webview_commands/set_all_cells";
import * as WebviewCommand from "../../../extension/vscode_runtime/webview_commands/webview_command";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const THE_STORY_WITH_TWO_SUGGESTIONS = String.raw`
<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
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
                String.raw`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`,
            ],
            [
                "rejecting drops the suggestion, leaving the cell as it is",
                "reject",
                String.raw`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" suggestion="<!-- cell: markdown id=\"c2\" --\>\n\nHe heard the bell." -->

He heard the bell twice.
`,
            ],
        ])("%s", async (_, verdict, expected) => {
            const session = OpenStory.openStory(THE_STORY_WITH_TWO_SUGGESTIONS);

            await new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", verdict).invoke(session);

            const saved = Storydoc.Document.deserialize(
                Vscode.files.get(OpenStory.STORY_FILE) ?? "",
            );
            const savedExpected = Storydoc.Document.deserialize(expected);
            Vitest.expect(saved.cells).toEqual(savedExpected.cells);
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
                const documentRenderStateSynchronizer =
                    new WebviewRenderStateSynchronizer.DocumentRenderStateSynchronizer(
                        panel as never,
                    );
                session.subscribeToDiffs(documentRenderStateSynchronizer);

                await new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "reject").invoke(session);

                Vitest.expect(messagesSent).toContainEqual({
                    type: "updateCells",
                    cells: [
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.',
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
                        postMessage: (message: string) => {
                            const commandSent =
                                WebviewCommand.deserializeWebviewCommand(message);
                            messagesSent.push(commandSent);
                        },
                    },
                };
                const documentRenderStateInitializer =
                    new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                        panel as never,
                    );

                session.subscribeToDocument(documentRenderStateInitializer);

                const theStory = Storydoc.Document.deserialize(
                    THE_STORY_WITH_TWO_SUGGESTIONS,
                );
                const expectedCommand =
                    new SetAllCells.SetAllCellsWebviewCommand(theStory.cells);
                Vitest.expect(messagesSent[0]).toStrictEqual(expectedCommand);
            },
        );

        Vitest.it(
            "brings the suggestion back when accepting it is undone, and accepts it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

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
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                const command =
                    new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "accept");
                await command.invoke(session);

                editsRecorded[0].undo();
                const undone = session.document.cells;
                editsRecorded[0].redo();
                const redone = session.document.cells;

                const undoneExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                const redoneExpected = Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                Vitest.expect([undone, redone]).toEqual([
                    undoneExpected.cells,
                    redoneExpected.cells,
                ]);
            },
        );

        Vitest.it(
            "brings the suggestion back when rejecting it is undone, and rejects it again when redone",
            async () => {
                const storyFile = Vscode.Uri.file("/stories/the_door.author");
                const session = AuthorFileSession.AuthorFileSession.fromText(
                    storyFile as never,
                    String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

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
                const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(edited as never);
                session.subscribeToDiffs(undoTracker);
                const command =
                    new ReviewTheSuggestion.ReviewTheSuggestionCommand("c1", "reject");
                await command.invoke(session);

                editsRecorded[0].undo();
                const undone = session.document.cells;
                editsRecorded[0].redo();
                const redone = session.document.cells;

                const undoneExpected = Storydoc.Document.deserialize(String.raw`<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\"c1\" --\>\n\nShe saw the door." -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                const redoneExpected = Storydoc.Document.deserialize(`<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.
`);
                Vitest.expect([undone, redone]).toEqual([
                    undoneExpected.cells,
                    redoneExpected.cells,
                ]);
            },
        );
    },
);
