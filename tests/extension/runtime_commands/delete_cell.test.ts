import * as Vitest from "vitest";

import * as DeleteCell from "../../../extension/vscode_runtime/runtime_commands/delete_cell";
import type * as AuthorFileEditorSession from "../../../extension/vscode_runtime/author_file_editor_session";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const A_STORY_IN_A_PART = `
<!-- cell: part title="Book One" id="p1" -->

<!-- cell: chapter title="The Door" id="c1" -->

<!-- cell: markdown id="m1" -->

She saw the door.

<!-- cell: chapter title="The Bell" id="c2" -->
`;

function cellIds(
    session: AuthorFileEditorSession.AuthorFileEditorSession,
): string[] {
    return session.document.cells.map((cell) => cell.uniqueId);
}

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);

Vitest.describe("DeleteCellCommand — deletes a cell", () => {
    Vitest.it(
        "takes out the cell it is given and leaves the rest where they were",
        async () => {
            const session = OpenStory.storyOfThreeCells();
            await DeleteCell.DeleteCellCommand.deserialize({
                cellId: "c2",
            }).invoke(session);
            Vitest.expect(cellIds(session)).toEqual(["c1", "c3"]);
        },
    );

    Vitest.it(
        "leaves the document alone when there is no cell at that index",
        async () => {
            const session = OpenStory.storyOfThreeCells();
            await DeleteCell.DeleteCellCommand.deserialize({
                cellId: "nowhere",
            }).invoke(session);
            Vitest.expect(cellIds(session)).toEqual(["c1", "c2", "c3"]);
        },
    );

    Vitest.it("asks nothing about a section holding nothing", async () => {
        const session = OpenStory.openStory(A_STORY_IN_A_PART);

        await DeleteCell.DeleteCellCommand.deserialize({ cellId: "c2" }).invoke(
            session,
        );

        Vitest.expect(Vscode.shownMessages).toEqual([]);
        Vitest.expect(cellIds(session)).toEqual(["p1", "c1", "m1"]);
    });
});

Vitest.describe(
    "DeleteCellCommand — deletes a section that holds other cells",
    () => {
        Vitest.it("asks the author what is to go with it", async () => {
            const session = OpenStory.openStory(A_STORY_IN_A_PART);

            await DeleteCell.DeleteCellCommand.deserialize({
                cellId: "c1",
            }).invoke(session);

            Vitest.expect(Vscode.shownMessages[0]).toBe(
                "Delete “The Door” and the 1 section under it?",
            );
        });

        Vitest.it(
            "counts everything under it, however deep it stands",
            async () => {
                const session = OpenStory.openStory(A_STORY_IN_A_PART);

                await DeleteCell.DeleteCellCommand.deserialize({
                    cellId: "p1",
                }).invoke(session);

                Vitest.expect(Vscode.shownMessages[0]).toBe(
                    "Delete “Book One” and the 3 sections under it?",
                );
            },
        );

        Vitest.it(
            "takes the whole section when that is what the author asked for",
            async () => {
                const session = OpenStory.openStory(A_STORY_IN_A_PART);
                Vscode.dialogs.answerToTheWarning = "Delete All";

                await DeleteCell.DeleteCellCommand.deserialize({
                    cellId: "c1",
                }).invoke(session);

                Vitest.expect(cellIds(session)).toEqual(["p1", "c2"]);
            },
        );

        Vitest.it(
            "takes the cell alone and leaves what it held where it stands",
            async () => {
                const session = OpenStory.openStory(A_STORY_IN_A_PART);
                Vscode.dialogs.answerToTheWarning = "Only This One";

                await DeleteCell.DeleteCellCommand.deserialize({
                    cellId: "c1",
                }).invoke(session);

                Vitest.expect(cellIds(session)).toEqual(["p1", "m1", "c2"]);
            },
        );

        Vitest.it(
            "deletes nothing when the author answers neither",
            async () => {
                const session = OpenStory.openStory(A_STORY_IN_A_PART);

                await DeleteCell.DeleteCellCommand.deserialize({
                    cellId: "p1",
                }).invoke(session);

                Vitest.expect(cellIds(session)).toEqual([
                    "p1",
                    "c1",
                    "m1",
                    "c2",
                ]);
            },
        );
    },
);

Vitest.describe("DeleteCellCommand — deletes a cell with a suggestion", () => {
    Vitest.it("deletes the cell together with its suggestion", async () => {
        const session = OpenStory.openStory(
            '<!-- cell: chapter id="c1" title="One" -->\n\n' +
                '<!-- cell: markdown id="c2" -->\n\nShe saw the door.\n\n' +
                '<!-- suggestion: id="c2" -->\n<!-- change: text from="16" removed="" written=" at last" -->\n',
        );

        await DeleteCell.DeleteCellCommand.deserialize({ cellId: "c2" }).invoke(
            session,
        );

        Vitest.expect(session.document.serialize()).toBe(
            '<!-- cell: chapter id="c1" title="One" -->\n',
        );
    });
});
