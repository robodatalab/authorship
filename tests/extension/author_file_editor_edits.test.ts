import * as Vitest from "vitest";

import * as AuthorFileSession from "../../extension/vscode_runtime/author_file_session";
import * as VscodeUndoTracker from "../../extension/vscode_runtime/change_tracking/vscode_undo_tracker";
import * as NoteCell from "authordoc/cells/note_cell";
import * as Diff from "authordoc/diff";
import * as Suggestion from "authordoc/suggestion";
import * as Vscode from "./vscode";

const DOCUMENT_PATH = "/stories/expat_pet.author";

const THE_CHAPTER = '<!-- cell: chapter id="c0" title="One" -->\n';
const SHE_SAW = '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n';
const HE_HEARD = '<!-- cell: markdown id="c2" -->\n\nHe heard the bell.\n';
const THE_STORY = THE_CHAPTER + "\n" + SHE_SAW + "\n" + HE_HEARD;

interface RecordedEdit {
    undo(): void;
    redo(): void;
}

interface OpenSession {
    session: AuthorFileSession.AuthorFileSession;
    editsRecorded: RecordedEdit[];
}

function openSession(text: string): OpenSession {
    const edited = new Vscode.EventEmitter<RecordedEdit>();
    const editsRecorded: RecordedEdit[] = [];
    edited.event((edit) => editsRecorded.push(edit));
    const session = AuthorFileSession.AuthorFileSession.fromText(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        text,
    );
    const undoTracker = new VscodeUndoTracker.VsCodeUndoTracker(
        session,
        edited as never,
    );
    session.subscribeToDiffs(undoTracker);
    return {
        session,
        editsRecorded,
    };
}

function typing(
    session: AuthorFileSession.AuthorFileSession,
    cellId: string,
    markdownItStoodAs: string,
    typed: string,
): void {
    let markdown = markdownItStoodAs;
    for (const character of typed) {
        markdown += character;
        session.theAuthorTypedInTheCell(cellId, markdown);
    }
}

function cellsOf(session: AuthorFileSession.AuthorFileSession): string[] {
    return session.document.cells.map(
        (cell) => `${cell.uniqueId}:${cell.kind}:${cell.source}`,
    );
}

Vitest.describe("what a change to the document records", () => {
    Vitest.it("begins another edit when the author leaves the cell and comes back", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        session.theAuthorIsEditingTheCell(null);
        typing(session, "c1", "She saw the door.!!", "!!");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("does not let one run of typing grow without end", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!".repeat(60));

        Vitest.expect(editsRecorded).toHaveLength(2);
    });
});

Vitest.describe("undoing and redoing what the author did", () => {
    Vitest.it("takes back a cell the author put in, and puts it back where it stood", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        session.modifyDocument((story) => {
            const [chapter, sheSaw, heHeard] = story.cells;
            const note = new NoteCell.NoteCell();
            const storyWithTheNote = story.withCells([chapter, note, sheSaw, heHeard]);
            return storyWithTheNote;
        });
        const withTheNote = cellsOf(session);

        Vitest.expect(withTheNote).toHaveLength(4);
        Vitest.expect(session.document.cells[1].kind).toEqual("note");

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(cellsOf(session)).toEqual(withTheNote);
    });

    Vitest.it("writes back a cell the author deleted, where it stood", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        session.modifyDocument((story) => {
            const [chapter, , heHeard] = story.cells;
            const storyWithoutTheCell = story.withCells([chapter, heHeard]);
            return storyWithoutTheCell;
        });

        Vitest.expect(cellsOf(session)).toEqual([
            "c0:chapter:",
            "c2:markdown:He heard the bell.",
        ]);

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(cellsOf(session)).toEqual([
            "c0:chapter:",
            "c2:markdown:He heard the bell.",
        ]);
    });

    Vitest.it("puts a cell the author moved back in the order it stood in", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        session.modifyDocument((story) => {
            const [chapter, sheSaw, heHeard] = story.cells;
            const storyReordered = story.withCells([heHeard, chapter, sheSaw]);
            return storyReordered;
        });

        Vitest.expect(session.document.cells.map((cell) => cell.uniqueId)).toEqual([
            "c2",
            "c0",
            "c1",
        ]);

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cells.map((cell) => cell.uniqueId)).toEqual([
            "c2",
            "c0",
            "c1",
        ]);
    });

    Vitest.it("unfolds a cell the author folded, and folds it again", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        session.modifyDocument((story) => {
            const [chapter] = story.cells;
            const chapterFolded = chapter.withFolded(true);
            const storyFolded = story.withCell(chapterFolded);
            return storyFolded;
        });

        Vitest.expect(session.document.cellWithId("c0")?.folded).toBe(true);

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cellWithId("c0")?.folded).toBe(true);
    });

    Vitest.it("undoes what the edit changed and leaves alone what the file changed since", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        session.theAuthorIsEditingTheCell("c1");
        session.theAuthorTypedInTheCell("c1", "She saw the gate.");
        session.importTheFileLeavingTheCellTheAuthorIsEditing(
            THE_CHAPTER +
                "\n" +
                SHE_SAW +
                "\n" +
                '<!-- cell: markdown id="c2" -->\n\nHe heard a bell.\n',
        );

        editsRecorded[0].undo();

        Vitest.expect(cellsOf(session)).toEqual([
            "c0:chapter:",
            "c1:markdown:She saw the door.",
            "c2:markdown:He heard a bell.",
        ]);
    });
});

Vitest.describe("the suggestions the document holds", () => {
    const SUGGESTED_AT_LAST =
        '<!-- suggestion: id="c1" -->\n<!-- change: text from="16" removed="" written=" at last" -->\n';
    const THE_STORY_WITH_A_SUGGESTION =
        THE_CHAPTER + "\n" + SHE_SAW + "\n" + SUGGESTED_AT_LAST + "\n" + HE_HEARD;

    Vitest.it("are kept from the file opened", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        const kept = session.document.suggestions.map((suggestion) => suggestion.cellId);

        Vitest.expect(kept).toEqual(["c1"]);
    });

    Vitest.it("take a change to a cell with a suggestion into its diff, leaving the cell as it stands", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        session.modifyDocument((document) => {
            const cellShown = document.cellWithId("c1")!;
            const cellChanged = cellShown.withSource("She saw the door at last, once.");
            const documentChanged = document.withCell(cellChanged);
            return documentChanged;
        });

        Vitest.expect(session.document.serialize()).toBe(
            THE_CHAPTER + "\n" + SHE_SAW + "\n" +
                '<!-- suggestion: id="c1" -->\n<!-- change: text from="16" removed="" written=" at last, once" -->\n' +
                "\n" + HE_HEARD,
        );
    });

    Vitest.it("take a change that touches no cell but a suggestion", () => {
        const { session } = openSession(THE_STORY);
        const emptyDiff = new Diff.AuthorDocDiff([]);
        const suggestion = new Suggestion.Suggestion("c2", emptyDiff);

        session.modifyDocument((document) => {
            const documentWithTheSuggestion = document.withSuggestion(suggestion);
            return documentWithTheSuggestion;
        });

        const suggested = session.document.suggestions.map((held) => held.cellId);
        Vitest.expect(suggested).toEqual(["c2"]);
    });

    Vitest.describe("undone and redone", () => {
        const SUGGESTED_AT_LAST_ONCE =
            '<!-- suggestion: id="c1" -->\n<!-- change: text from="16" removed="" written=" at last, once" -->\n';

        Vitest.it("take back a change a command made to a suggestion, and make it again", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.modifyDocument((document) => {
                const cellShown = document.cellWithId("c1")!;
                const cellChanged = cellShown.withSource("She saw the door at last, once.");
                const documentChanged = document.withCell(cellChanged);
                return documentChanged;
            });
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(
                THE_CHAPTER + "\n" + SHE_SAW + "\n" + SUGGESTED_AT_LAST_ONCE + "\n" + HE_HEARD,
            );
        });

        Vitest.it("take back, as one edit, a change to a cell with a suggestion and to a cell without one", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.modifyDocument((document) => {
                const sheSaw = document.cellWithId("c1")!;
                const heHeard = document.cellWithId("c2")!;
                const sheSawChanged = sheSaw.withSource("She saw the door at last, once.");
                const heHeardChanged = heHeard.withSource("He heard the bell twice.");
                const documentWithSheSawChanged = document.withCell(sheSawChanged);
                const documentChanged = documentWithSheSawChanged.withCell(heHeardChanged);
                return documentChanged;
            });

            Vitest.expect(editsRecorded).toHaveLength(1);

            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(
                THE_CHAPTER + "\n" + SHE_SAW + "\n" + SUGGESTED_AT_LAST_ONCE + "\n" +
                    '<!-- cell: markdown id="c2" -->\n\nHe heard the bell twice.\n',
            );
        });
    });
});
