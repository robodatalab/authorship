import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as HighlightRenderer from "../../../extension/webview/markdown/HighlightRenderer";
import * as StoryTextHighlight from "../../../extension/webview/markdown/StoryTextHighlight";
import * as FindMatchHighlight from "../../../extension/webview/markdown/FindMatchHighlight";
import * as ProseErrorHighlight from "../../../extension/webview/markdown/ProseErrorHighlight";

Vitest.describe("HighlightRenderer", () => {
    let root: ReactDomClient.Root;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.it.each([
        {
            name: "story text in its colour",
            highlight: new StoryTextHighlight.StoryTextHighlight({
                startCharacterOffsetInCell: 8,
                endCharacterOffsetInCell: 21,
                highlightColor: 1,
                emphasized: false,
            }),
            rendered: {
                from: 8,
                to: 21,
                className:
                    "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-1",
                highlightName: "markdown-editor-story-text-highlight-1",
            },
        },
        {
            name: "story text in the emphasized shade of its colour",
            highlight: new StoryTextHighlight.StoryTextHighlight({
                startCharacterOffsetInCell: 8,
                endCharacterOffsetInCell: 21,
                highlightColor: 1,
                emphasized: true,
            }),
            rendered: {
                from: 8,
                to: 21,
                className:
                    "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-emphasized markdown-editor-story-text-highlight-1",
                highlightName:
                    "markdown-editor-story-text-highlight-emphasized-1",
            },
        },
        {
            name: "story text in the first colours again after the sixth",
            highlight: new StoryTextHighlight.StoryTextHighlight({
                startCharacterOffsetInCell: 8,
                endCharacterOffsetInCell: 19,
                highlightColor: 7,
                emphasized: false,
            }),
            rendered: {
                from: 8,
                to: 19,
                className:
                    "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-1",
                highlightName: "markdown-editor-story-text-highlight-1",
            },
        },
        {
            name: "a find match",
            highlight: new FindMatchHighlight.FindMatchHighlight({
                at: 4,
                end: 7,
                isCurrent: false,
            }),
            rendered: {
                from: 4,
                to: 7,
                className: "author-file-editor-find-match",
                highlightName: "author-file-editor-find-match",
            },
        },
        {
            name: "the current find match",
            highlight: new FindMatchHighlight.FindMatchHighlight({
                at: 4,
                end: 7,
                isCurrent: true,
            }),
            rendered: {
                from: 4,
                to: 7,
                className:
                    "author-file-editor-find-match author-file-editor-find-match-current",
                highlightName: "author-file-editor-find-match-current",
            },
        },
        {
            name: "what the checks found in the prose",
            highlight: new ProseErrorHighlight.ProseErrorHighlight({
                cellId: "c1",
                startCharacterOffsetInCell: 10,
                endCharacterOffsetInCell: 19,
                wordsInTheCell: "very very",
                isVisible: true,
                ruleThatFoundTheError: "echo",
                isAnErrorOf: "style",
                reasonForError: "“very very” says it twice.",
                correctVersion: "very",
            }),
            rendered: {
                from: 10,
                to: 19,
                className: "markdown-editor-mark markdown-editor-mark-style",
                highlightName: "markdown-editor-mark-style",
            },
        },
    ])("renders $name", async ({ highlight, rendered }) => {
        const renderHighlights = Vitest.vi.fn();
        const renderableText = {
            renderHighlights,
            locationOfRenderedText: () => null,
        };

        await React.act(async () => {
            root.render(
                <HighlightRenderer.HighlightRenderer
                    highlights={[highlight]}
                    renderableText={renderableText}
                />,
            );
        });

        Vitest.expect(renderHighlights.mock.calls).toMatchObject([
            [[rendered]],
        ]);
    });
});
