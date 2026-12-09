import * as Vitest from "vitest";
import { vi } from "vitest";

import * as AuthorFileEditorCommandCards from "../../../extension/webview/author_editor_old/author_file_editor_command_cards";
import * as FixStyle from "../../../extension/vscode_runtime/runtime_commands/fix_style";
import type * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const A_STORY_OF_TWO_CHAPTERS = `
<!-- cell: chapter title="One" id="ch1" -->

<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: chapter title="Two" id="ch2" -->

<!-- cell: markdown id="c2" -->

He heard the bell.
`;

function serverAnswers(pass: Record<string, unknown>): {
    url: string;
    body: unknown;
}[] {
    const asked: { url: string; body: unknown }[] = [];
    vi.stubGlobal("fetch", (url: string, sent?: { body: string }) => {
        asked.push({ url, body: sent?.body && JSON.parse(sent.body) });
        return Promise.resolve({
            ok: true,
            json: () =>
                Promise.resolve(
                    url.includes("status")
                        ? {
                              running: false,
                              error: null,
                              leftAlone: [],
                              sections: [],
                              ...pass,
                          }
                        : { id: OpenStory.STORY_FILE },
                ),
        });
    });
    return asked;
}

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("FixStyleCommand — the pass over the whole manuscript", () => {
    Vitest.it("is in the main menu as the sparkle", () => {
        Vitest.expect(
            AuthorFileEditorCommandCards.AUTHOR_FILE_EDITOR_COMMAND_CARDS.find(
                (card) => card.commandName === "fixStyle",
            )?.iconClassName,
        ).toBe("codicon codicon-sparkle");
    });

    Vitest.it(
        "sends the document and puts each corrected section in the cell it came from",
        async () => {
            const asked = serverAnswers({
                sections: [
                    { cellId: "c1", source: "She opened the door." },
                    { cellId: "c2", source: "The bell rang." },
                ],
            });

            const session = OpenStory.openStory(A_STORY_OF_TWO_CHAPTERS);
            const asItStoodWhenAsked = session.document.text;
            await new FixStyle.FixStyleCommand().invoke(session);

            Vitest.expect(asked[0].url).toContain("/fix/style");
            Vitest.expect(asked[0].body).toEqual({
                path: OpenStory.STORY_FILE,
                text: asItStoodWhenAsked,
            });
            Vitest.expect(asked[1].url).toContain(
                `/fix/style/status?id=${encodeURIComponent(OpenStory.STORY_FILE)}`,
            );
            const firstCell = session.document.cellWithId(
                "c1",
            ) as MarkdownCell.MarkdownCell;
            const secondCell = session.document.cellWithId(
                "c2",
            ) as MarkdownCell.MarkdownCell;
            Vitest.expect(firstCell.markdownText).toBe("She opened the door.");
            Vitest.expect(secondCell.markdownText).toBe("The bell rang.");
        },
    );

    Vitest.it(
        "names the sections it left as the author wrote them",
        async () => {
            serverAnswers({
                sections: [{ cellId: "c2", source: "The bell rang." }],
                leftAlone: [
                    {
                        opening: "She saw the door.",
                        why: "it came back mid-sentence",
                    },
                ],
            });

            const session = OpenStory.openStory(A_STORY_OF_TWO_CHAPTERS);
            await new FixStyle.FixStyleCommand().invoke(session);

            const firstCell = session.document.cellWithId(
                "c1",
            ) as MarkdownCell.MarkdownCell;
            Vitest.expect(firstCell.markdownText).toBe("She saw the door.");
            Vitest.expect(Vscode.shownMessages.at(-1)).toBe(
                "One section was left as you wrote it: “She saw the door.…” — it came back mid-sentence",
            );
        },
    );

    Vitest.it("says why the pass stopped", async () => {
        serverAnswers({ error: "the model is not serving" });

        await new FixStyle.FixStyleCommand().invoke(
            OpenStory.openStory(A_STORY_OF_TWO_CHAPTERS),
        );

        Vitest.expect(Vscode.shownMessages.at(-1)).toContain(
            "Cannot fix the style",
        );
    });
});
