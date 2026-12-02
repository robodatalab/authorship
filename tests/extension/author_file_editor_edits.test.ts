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
    undoEverythingRecorded(): void;
    redoEverythingRecorded(): void;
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
        undoEverythingRecorded: () => {
            for (const edit of [...editsRecorded].reverse()) {
                edit.undo();
            }
        },
        redoEverythingRecorded: () => {
            for (const edit of editsRecorded) {
                edit.redo();
            }
        },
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
    Vitest.it("records nothing when the change writes what already stood there", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        session.theAuthorTypedInTheCell("c1", "She saw the door.");

        Vitest.expect(editsRecorded).toEqual([]);
    });

    Vitest.it("records nothing when the change touches no cell at all", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        session.modifyDocument((story) => story);

        Vitest.expect(editsRecorded).toEqual([]);
    });

    Vitest.it("records one edit for a run of keystrokes in the one cell", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "door!!!");

        Vitest.expect(editsRecorded).toHaveLength(1);
    });

    Vitest.it("begins another edit at the space between two words", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!! Then");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("begins another edit when the author types in another cell", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        typing(session, "c2", "He heard the bell.", "!!");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("begins another edit when the author leaves the cell and comes back", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        session.theAuthorIsEditingTheCell(null);
        typing(session, "c1", "She saw the door.!!", "!!");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("begins another edit when a command changed the document in between", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        session.modifyDocument((story) => {
            const [chapter] = story.cells;
            const chapterFolded = chapter.withFolded(true);
            const storyFolded = story.withCell(chapterFolded);
            return storyFolded;
        });
        typing(session, "c1", "She saw the door.!!", "!!");

        Vitest.expect(editsRecorded).toHaveLength(3);
    });

    Vitest.it("begins another edit once the document has been saved", async () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        await session.writeTheDocumentToItsFile();
        typing(session, "c1", "She saw the door.!!", "!!");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("begins another edit once the author has undone one", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!!");
        editsRecorded[0].undo();
        typing(session, "c1", "She saw the door.", "!!");

        Vitest.expect(editsRecorded).toHaveLength(2);
    });

    Vitest.it("does not let one run of typing grow without end", () => {
        const { session, editsRecorded } = openSession(THE_STORY);

        typing(session, "c1", "She saw the door.", "!".repeat(60));

        Vitest.expect(editsRecorded).toHaveLength(2);
    });
});

Vitest.describe("undoing and redoing what the author did", () => {
    Vitest.it("puts back the text a keystroke wrote, and writes it again", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        session.theAuthorTypedInTheCell("c1", "She saw the door!");
        editsRecorded[0].undo();

        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();

        Vitest.expect(session.document.cellWithId("c1")?.source).toEqual(
            "She saw the door!",
        );
    });

    Vitest.it("takes back the whole run the author typed, and writes it again", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        typing(session, "c1", "She saw the door.", "way");

        Vitest.expect(editsRecorded).toHaveLength(1);
        Vitest.expect(session.document.cellWithId("c1")?.source).toEqual(
            "She saw the door.way",
        );

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);

        editsRecorded[0].redo();
        Vitest.expect(session.document.cellWithId("c1")?.source).toEqual(
            "She saw the door.way",
        );
    });

    Vitest.it("takes back one run of typing at a time, newest first", () => {
        const { session, editsRecorded } = openSession(THE_STORY);
        const asItStood = session.document.text;

        typing(session, "c1", "She saw the door.", " It opened.");

        Vitest.expect(editsRecorded).toHaveLength(2);

        editsRecorded[1].undo();
        Vitest.expect(session.document.cellWithId("c1")?.source).toEqual(
            "She saw the door. It",
        );

        editsRecorded[0].undo();
        Vitest.expect(session.document.text).toEqual(asItStood);
    });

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

    Vitest.it("undoes every change the author made, however many ways they changed it", () => {
        const { session, undoEverythingRecorded, redoEverythingRecorded } =
            openSession(THE_STORY);
        const asItStood = session.document.text;

        session.theAuthorTypedInTheCell("c1", "She saw the gate.");
        session.modifyDocument((story) => {
            const [chapter, sheSaw, heHeard] = story.cells;
            const note = new NoteCell.NoteCell();
            const storyWithTheNote = story.withCells([chapter, sheSaw, note, heHeard]);
            return storyWithTheNote;
        });
        session.modifyDocument((story) => {
            const [, sheSaw, note, heHeard] = story.cells;
            const storyWithoutTheChapter = story.withCells([sheSaw, note, heHeard]);
            return storyWithoutTheChapter;
        });
        session.modifyDocument((story) => {
            const [sheSaw, note, heHeard] = story.cells;
            const storyReordered = story.withCells([note, sheSaw, heHeard]);
            return storyReordered;
        });
        const asTheAuthorLeftIt = cellsOf(session);

        undoEverythingRecorded();
        Vitest.expect(session.document.text).toEqual(asItStood);

        redoEverythingRecorded();
        Vitest.expect(cellsOf(session)).toEqual(asTheAuthorLeftIt);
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

    Vitest.it("are written back to the file with the cells", async () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        await session.writeTheDocumentToItsFile();

        Vitest.expect(Vscode.files.get(DOCUMENT_PATH)).toBe(THE_STORY_WITH_A_SUGGESTION);
    });

    Vitest.it("stay as they are while the author edits the cells", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        typing(session, "c2", "He heard the bell.", " Twice.");

        Vitest.expect(session.document.serialize()).toBe(
            THE_CHAPTER + "\n" + SHE_SAW + "\n" + SUGGESTED_AT_LAST + "\n" +
                '<!-- cell: markdown id="c2" -->\n\nHe heard the bell. Twice.\n',
        );
    });

    Vitest.it("patch their cell with their diff once accepted, leaving every cell where it stood, and are dropped", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        session.acceptTheSuggestion("c1");

        Vitest.expect([cellsOf(session), session.document.suggestions]).toEqual([
            ["c0:chapter:", "c1:markdown:She saw the door at last.", "c2:markdown:He heard the bell."],
            [],
        ]);
    });

    Vitest.it("are dropped once rejected, leaving their cell as it is", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        session.rejectTheSuggestion("c1");

        Vitest.expect(session.document.serialize()).toBe(THE_STORY);
    });

    Vitest.it("take what the author types in a cell with a suggestion into its diff, leaving the cell as it stands", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        session.theAuthorTypedInTheCell("c1", "She saw the door at last, slowly.");

        Vitest.expect(session.document.serialize()).toBe(
            THE_CHAPTER + "\n" + SHE_SAW + "\n" +
                '<!-- suggestion: id="c1" -->\n<!-- change: text from="16" removed="" written=" at last, slowly" -->\n' +
                "\n" + HE_HEARD,
        );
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

    Vitest.it("are dropped once the author changes the cell back to how it stands", () => {
        const { session } = openSession(THE_STORY_WITH_A_SUGGESTION);

        session.theAuthorTypedInTheCell("c1", "She saw the door.");

        Vitest.expect(session.document.serialize()).toBe(THE_STORY);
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

        Vitest.it("record one edit for a run of keystrokes typed into a suggestion", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            typing(session, "c1", "She saw the door at last.", "!!!");

            Vitest.expect(editsRecorded).toHaveLength(1);
        });

        Vitest.it("take back what the author typed into a suggestion, and type it again", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.theAuthorTypedInTheCell("c1", "She saw the door at last, once.");
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(
                THE_CHAPTER + "\n" + SHE_SAW + "\n" + SUGGESTED_AT_LAST_ONCE + "\n" + HE_HEARD,
            );
        });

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

        Vitest.it("come back as they stood when the author takes back accepting one, and are accepted again", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.acceptTheSuggestion("c1");
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(
                THE_CHAPTER + "\n" + '<!-- cell: markdown id="c1" -->\n\nShe saw the door at last.\n' + "\n" + HE_HEARD,
            );
        });

        Vitest.it("come back when the author takes back rejecting one, and are rejected again", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.rejectTheSuggestion("c1");
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY);
        });

        Vitest.it("come back when the author takes back changing the cell back to how it stands", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.theAuthorTypedInTheCell("c1", "She saw the door.");
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);

            editsRecorded[0].redo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY);
        });

        Vitest.it("stay as they are when the author takes back an edit of a cell without one", () => {
            const { session, editsRecorded } = openSession(THE_STORY_WITH_A_SUGGESTION);

            session.theAuthorTypedInTheCell("c2", "He heard the bell!");
            editsRecorded[0].undo();

            Vitest.expect(session.document.serialize()).toBe(THE_STORY_WITH_A_SUGGESTION);
        });
    });
});
