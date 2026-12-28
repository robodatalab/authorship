import * as Vitest from "vitest";

import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as AuthorFileWatcher from "../../../../extension/document_session/change_tracking/author_file_watcher";
import * as VscodeUndoTracker from "../../../../extension/document_session/change_tracking/vscode_undo_tracker";
import * as Vscode from "../../vscode";

Vitest.describe("watchTheAuthorFileForChanges", () => {
    Vitest.beforeEach(() => {
        Vscode.files.clear();
        Vscode.watchersOnTheFiles.length = 0;
    });

    Vitest.it(
        "reloads the story when something else writes its file",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/story.author") as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            AuthorFileWatcher.watchTheAuthorFileForChanges(
                session,
                null as never,
            );
            Vscode.files.set(
                "/stories/story.author",
                `<!-- cell: markdown id="c1" -->

6 7 8 9 10
`,
            );

            await Vscode.watchersOnTheFiles[0].theFileChanged();

            Vitest.expect(session.document.cells).toEqual([
                new MarkdownCell.MarkdownCell("6 7 8 9 10", false, "c1"),
            ]);
        },
    );

    Vitest.it(
        "adds no undo step when the editor itself saves the story",
        async () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/story.author") as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            AuthorFileWatcher.watchTheAuthorFileForChanges(
                session,
                null as never,
            );
            const edited = new Vscode.EventEmitter<unknown>();
            const undoSteps: unknown[] = [];
            edited.event((undoStep) => undoSteps.push(undoStep));
            session.subscribeToDiffs(
                new VscodeUndoTracker.VsCodeUndoTracker(edited as never),
            );
            await session.save(
                Vscode.Uri.file("/stories/story.author") as never,
            );

            await Vscode.watchersOnTheFiles[0].theFileChanged();

            Vitest.expect(undoSteps).toEqual([]);
        },
    );
});
