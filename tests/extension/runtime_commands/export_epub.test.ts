import * as Vitest from "vitest";
import { vi } from "vitest";

import * as ExportEpub from "../../../extension/vscode_runtime/runtime_commands/export_epub";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("ExportEpubCommand — exports the document as an EPUB", () => {
    Vitest.it(
        "asks the server to bind the document, writing nothing itself",
        async () => {
            const asked: { url: string; body: unknown }[] = [];
            vi.stubGlobal("fetch", (url: string, sent: { body: string }) => {
                asked.push({ url, body: JSON.parse(sent.body) });
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve({ path: "/stories/story.epub" }),
                });
            });

            const session = OpenStory.storyOfThreeCells();
            const asItStoodWhenAsked = session.document.text;

            await new ExportEpub.ExportEpubCommand().invoke(session);

            Vitest.expect(
                Vscode.files.get(OpenStory.STORY_FILE),
            ).toBeUndefined();
            Vitest.expect(asked[0].url).toContain("/export/epub");
            Vitest.expect(asked[0].body).toEqual({
                path: OpenStory.STORY_FILE,
                text: asItStoodWhenAsked,
                force: false,
            });
            Vitest.expect(Vscode.shownMessages).toContain(
                "Exported story.epub",
            );
        },
    );

    Vitest.it(
        "tells the author when the server refuses the export",
        async () => {
            vi.stubGlobal("fetch", () =>
                Promise.resolve({
                    ok: false,
                    status: 500,
                    json: () =>
                        Promise.resolve({ detail: "no model is serving" }),
                }),
            );

            await new ExportEpub.ExportEpubCommand().invoke(
                OpenStory.storyOfThreeCells(),
            );

            Vitest.expect(Vscode.shownMessages[0]).toContain(
                "no model is serving",
            );
        },
    );
});
