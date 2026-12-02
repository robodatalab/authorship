import * as vscode from "vscode";

import * as Vscode from "../vscode";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";

export const STORY_FILE = "/stories/story.author";

export const sentToThePage: unknown[] = [];

const closingTheStoryEditor: (() => void)[] = [];

export function openStory(text: string): AuthorFileSession.AuthorFileSession {
    const session = AuthorFileSession.AuthorFileSession.fromText(
        vscode.Uri.file(STORY_FILE) as never,
        text.replace(/^\n/, ""),
    );
    return session;
}

export function closeTheStoryEditor(): void {
    for (const close of closingTheStoryEditor.splice(0)) {
        close();
    }
}

export function storyOfThreeCells(): AuthorFileSession.AuthorFileSession {
    return openStory(`
<!-- cell: chapter title="One" id="c1" -->

<!-- cell: markdown id="c2" -->

She saw the door.

<!-- cell: markdown id="c3" -->

He heard the bell.
`);
}

export function forgetWhatTheEditorDid(): void {
    sentToThePage.length = 0;
    closingTheStoryEditor.length = 0;
    Vscode.files.clear();
    Vscode.executedCommands.length = 0;
    Vscode.shownMessages.length = 0;
    Vscode.dialogs.filesTheAuthorChose = [];
    Vscode.dialogs.answerToTheWarning = undefined;
    Vscode.settings.clear();
}
