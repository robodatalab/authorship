import * as Vitest from "vitest";
import * as vscode from "vscode";

import * as AuthorFileSession from "../../../extension/document_session/author_file_session";
import * as InsertCell from "../../../extension/vscode_runtime/runtime_commands/insert_cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";

Vitest.describe("InsertCellCommand — inserts a cell", () => {
    Vitest.it(
        "puts the new cell before the one it was asked to precede",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );

            new InsertCell.InsertCellCommand("c2", "note").invoke(session);

            Vitest.expect(session.document.cells).toEqual([
                Vitest.expect.any(ChapterCell.ChapterCell),
                Vitest.expect.any(NoteCell.NoteCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
                Vitest.expect.any(MarkdownCell.MarkdownCell),
            ]);
        },
    );

    Vitest.it("starts it as a blank of its kind", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new InsertCell.InsertCellCommand("c2", "chapter").invoke(session);

        const chapter = session.document.cells[1] as ChapterCell.ChapterCell;
        Vitest.expect([chapter, chapter.title, chapter.chapterText]).toEqual([
            Vitest.expect.any(ChapterCell.ChapterCell),
            "",
            "",
        ]);
    });

    Vitest.it("starts a salient concept untitled", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new InsertCell.InsertCellCommand("c2", "salient-concept").invoke(
            session,
        );

        const concept = session.document
            .cells[1] as SalientConceptCell.SalientConceptCell;
        Vitest.expect([concept, concept.title, concept.references]).toEqual([
            Vitest.expect.any(SalientConceptCell.SalientConceptCell),
            "",
            [],
        ]);
    });

    Vitest.it("puts it at the end when it precedes no cell at all", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new InsertCell.InsertCellCommand(null, "note").invoke(session);

        Vitest.expect(session.document.cells[3]).toBeInstanceOf(
            NoteCell.NoteCell,
        );
    });

    Vitest.it("puts it at the top when it precedes the first cell", () => {
        const session = AuthorFileSession.AuthorFileSession.fromText(
            vscode.Uri.file("/stories/story.author"),
            `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
        );

        new InsertCell.InsertCellCommand("c1", "note").invoke(session);

        Vitest.expect(session.document.cells[0]).toBeInstanceOf(
            NoteCell.NoteCell,
        );
    });

    Vitest.it(
        "puts it at the end when it precedes a cell the document has not got",
        () => {
            const session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                `<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`,
            );

            new InsertCell.InsertCellCommand("nowhere", "note").invoke(session);

            Vitest.expect(session.document.cells[3]).toBeInstanceOf(
                NoteCell.NoteCell,
            );
        },
    );
});
