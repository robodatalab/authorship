import * as Vitest from "vitest";
import * as monaco from "monaco-editor/editor/editor.api";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";
import * as vscode from "vscode";

import * as CommandSerialization from "../../../extension/messaging/old_mechanism/command_serialization";
import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import type * as ApplyDiff from "../../../extension/vscode_runtime/runtime_commands/apply_diff";
import * as SetTextReferences from "../../../extension/vscode_runtime/webview_commands/set_text_references";
import * as WebviewRenderStateSynchronizer from "../../../extension/vscode_runtime/webview_commands/webview_render_state_synchronizer";
import * as RenderedDocument from "../../../extension/webview/controllers/document/rendered_document";
import * as WebviewCommandExecutor from "../../../extension/webview/webview_command_executor";

Vitest.describe("editing the story on the page", () => {
    let root: ReactDomClient.Root;
    let session: AuthorFileSession.AuthorFileSession;
    let open: (text: string) => Promise<void>;
    let click: (label: string) => Promise<void>;
    let write: (label: string, value: string) => Promise<void>;
    let receive: (message: string) => Promise<void>;

    Vitest.beforeEach(() => {
        (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        document.body.replaceChildren(container);
        root = ReactDomClient.createRoot(container);
        container.addEventListener("click", (event) => event.stopPropagation());
        open = async (text) => {
            session = AuthorFileSession.AuthorFileSession.fromText(
                vscode.Uri.file("/stories/story.author"),
                text,
            );
            const executor = await React.act(async () => {
                const createdExecutor =
                    new WebviewCommandExecutor.WebviewCommandExecutor(
                        root,
                        () => undefined,
                    );
                RenderedDocument.connect(createdExecutor, (message) => {
                    const command =
                        CommandSerialization.deserializeCommand<ApplyDiff.ApplyDiffCommand>(
                            message as string,
                        );
                    command.invoke(session);
                });
                return createdExecutor;
            });
            receive = async (message) => {
                await React.act(async () => {
                    executor.executeMessageReceivedFromVscodeRuntime(
                        new MessageEvent("message", { data: message }),
                    );
                });
            };
            const messages: string[] = [];
            session.subscribeToDocument(
                new WebviewRenderStateSynchronizer.DocumentRenderStateInitializer(
                    {
                        webview: {
                            postMessage: (message: string) =>
                                messages.push(message),
                        },
                    } as never,
                ),
            );
            await receive(messages[0]);
        };
        click = async (label) => {
            await React.act(async () => {
                document
                    .querySelector<HTMLElement>(`[aria-label="${label}"]`)!
                    .click();
            });
        };
        write = async (label, value) => {
            await React.act(async () => {
                const field = document.querySelector<HTMLInputElement>(
                    `[aria-label="${label}"]`,
                )!;
                const prototype = Object.getPrototypeOf(field);
                Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(
                    field,
                    value,
                );
                field.dispatchEvent(new Event("input", { bubbles: true }));
                field.dispatchEvent(new Event("change", { bubbles: true }));
            });
        };
    });

    Vitest.afterEach(async () => {
        await React.act(async () => {
            root.unmount();
        });
    });

    Vitest.describe("a cell", () => {
        const TWO_CHAPTERS = `<!-- cell: chapter id="h1" title="One" -->

<!-- cell: markdown id="c1" -->

1 2 3

<!-- cell: chapter id="h2" title="Two" -->
`;

        Vitest.it("gets the title the author writes", async () => {
            await open(TWO_CHAPTERS);
            await write("title of One", "First");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: chapter id="h1" title="First" -->

<!-- cell: markdown id="c1" -->

1 2 3

<!-- cell: chapter id="h2" title="Two" -->
`);
        });

        Vitest.it("moves with everything under it", async () => {
            await open(TWO_CHAPTERS);
            await click("Move One down");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: chapter id="h2" title="Two" -->

<!-- cell: chapter id="h1" title="One" -->

<!-- cell: markdown id="c1" -->

1 2 3
`);
        });

        Vitest.it("is deleted alone", async () => {
            await open(TWO_CHAPTERS);
            await click("Delete One");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

1 2 3

<!-- cell: chapter id="h2" title="Two" -->
`);
        });

        Vitest.it("is deleted with everything under it", async () => {
            await open(TWO_CHAPTERS);
            await click("Delete One and everything under it");
            Vitest.expect(session.document.serialize()).toBe(
                `<!-- cell: chapter id="h2" title="Two" -->
`,
            );
        });

        Vitest.it("is folded, alone or with the others", async () => {
            await open(TWO_CHAPTERS);
            await click("Fold One");
            Vitest.expect(
                session.document.cells.map((cell) => cell.getFolded()),
            ).toEqual([true, false, false]);
            await click("Fold everything");
            Vitest.expect(
                session.document.cells.map((cell) => cell.getFolded()),
            ).toEqual([true, true, true]);
        });

        Vitest.it("is added before another one, and at the end", async () => {
            await open(TWO_CHAPTERS);
            await write("Add before Two", "note");
            await write("Add at the end", "divider");
            Vitest.expect(
                session.document.cells.map((cell) => cell.constructor.name),
            ).toEqual([
                "ChapterCell",
                "MarkdownCell",
                "NoteCell",
                "ChapterCell",
                "DividerCell",
            ]);
        });

        Vitest.it("keeps or loses what is suggested for it", async () => {
            const suggested = `<!-- cell: markdown id="c1" suggestion="<!-- cell: markdown id=\\"c1\\" --\\>\\n\\n1 2" -->

1 2 3
`;
            await open(suggested);
            await click("Accept the suggestion");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

1 2 3
`);
            await open(suggested);
            await click("Reject the suggestion");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

1 2
`);
        });

        Vitest.it("gets a correction of its prose", async () => {
            await open(`<!-- cell: markdown id="c1" -->

1 too 3
`);
            const setTextReferences =
                new SetTextReferences.SetTextReferencesWebviewCommand({
                    checkProse: [
                        {
                            cellId: "c1",
                            startCharacterOffsetInCell: 2,
                            endCharacterOffsetInCell: 5,
                            wordsInTheCell: "too",
                            isVisible: true,
                            payload: {
                                title: "grammar",
                                description: "Did you mean 2?",
                                command: {
                                    title: "Fix It",
                                    message: { correctVersion: "2" },
                                },
                            },
                        },
                    ],
                });
            const message =
                CommandSerialization.serializeCommand(setTextReferences);
            await receive(message);
            await click("Fix too");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: markdown id="c1" -->

1 2 3
`);
        });
    });

    Vitest.describe("a plot", () => {
        const PLOT = `<!-- cell: plot id="p1" title="Harbour" edges="k1:e1>e2" concepts="s1" -->

<ol title="A storm">
<li id="e1">Rain</li>
<li id="e2">Wind</li>
</ol>

<!-- cell: salient-concept id="s1" title="Greed" -->

<!-- cell: salient-concept id="s2" title="Sea" -->

<!-- cell: character id="r1" title="Ann" -->

<!-- cell: place id="l1" title="Pier" -->
`;
        let plot: () => string;

        Vitest.beforeEach(async () => {
            await open(PLOT);
            plot = () => session.document.cellWithId("p1")!.serialize();
        });

        Vitest.it("references the concepts and characters chosen", async () => {
            await click("Harbour: Sea");
            await click("Harbour: Greed");
            await click("Harbour: Ann");
            Vitest.expect(plot())
                .toBe(`<!-- cell: plot id="p1" title="Harbour" edges="k1:e1>e2" concepts="s2" characters="r1" -->

<ol title="A storm">
<li id="e1">Rain</li>
<li id="e2">Wind</li>
</ol>`);
        });

        Vitest.it(
            "has the time, place and characters of an event",
            async () => {
                await write("Time of event 1", "noon");
                await write("Place of event 1", "l1");
                await click("event 1: Ann");
                Vitest.expect(plot())
                    .toBe(`<!-- cell: plot id="p1" title="Harbour" edges="k1:e1>e2" concepts="s1" -->

<ol title="A storm">
<li id="e1" timestamp="noon" place="l1" characters="r1">Rain</li>
<li id="e2">Wind</li>
</ol>`);
            },
        );

        Vitest.it("loses an event together with its connections", async () => {
            await click("Delete event 1");
            Vitest.expect(plot())
                .toBe(`<!-- cell: plot id="p1" title="Harbour" concepts="s1" -->

<ol title="A storm">
<li id="e2">Wind</li>
</ol>`);
        });

        Vitest.it("gets a new event", async () => {
            await click("Add an event to Harbour");
            Vitest.expect(
                (session.document.cellWithId("p1") as unknown as { nodes: [] })
                    .nodes,
            ).toHaveLength(3);
        });

        Vitest.it("has its events reordered", async () => {
            await click("Move event 2 up");
            Vitest.expect(plot()).toContain(`<li id="e2">Wind</li>
<li id="e1">Rain</li>`);
        });

        Vitest.it("has its events connected and disconnected", async () => {
            await click("Disconnect event 1 from event 2");
            Vitest.expect(plot()).not.toContain("edges");
            await write("Connect event 2 to", "e1");
            Vitest.expect(plot()).toMatch(/edges="[^"]+:e2>e1"/);
        });
    });

    Vitest.describe("a character, a place and a concept", () => {
        Vitest.it("reference the cells chosen", async () => {
            await open(`<!-- cell: character id="r1" title="Ann" -->

<!-- cell: salient-concept id="s1" title="Greed" -->

<!-- cell: place id="l1" title="Pier" -->

<!-- cell: place id="l2" title="Town" -->
`);
            await click("Ann: Greed");
            await write("Pier is in", "l2");
            Vitest.expect(session.document.serialize())
                .toBe(`<!-- cell: character id="r1" title="Ann" concepts="s1" -->

<!-- cell: salient-concept id="s1" title="Greed" -->

<!-- cell: place id="l1" title="Pier" parent="l2" -->

<!-- cell: place id="l2" title="Town" -->
`);
        });
    });

    Vitest.describe("text selected in the story", () => {
        const STORY = `<!-- cell: markdown id="c1" -->

one two three

<!-- cell: plot id="p1" title="Harbour" -->

<ol>
<li id="e1">Rain</li>
</ol>

<!-- cell: salient-concept id="s1" title="Greed" -->
`;

        Vitest.beforeEach(async () => {
            await open(STORY);
            await React.act(async () => {
                const [editor] = monaco.editor
                    .getEditors()
                    .filter((shown) => shown.getValue() === "one two three");
                editor.setSelection(new monaco.Range(1, 5, 1, 14));
            });
        });

        Vitest.it("tells an event of a plot, until it is removed", async () => {
            await click("Use the selected text for event 1");
            Vitest.expect(
                document.querySelector("blockquote")!.textContent,
            ).toBe("two three");
            Vitest.expect(
                session.document.cellWithId("p1")!.serialize(),
            ).toContain(`<li id="e1" words="c1:4-13">Rain</li>`);

            await click("Remove the text of event 1");
            Vitest.expect(
                session.document.cellWithId("p1")!.serialize(),
            ).toContain(`<li id="e1">Rain</li>`);
        });

        Vitest.it("starts a new event", async () => {
            await click("Add an event to Harbour");
            Vitest.expect(
                session.document.cellWithId("p1")!.serialize(),
            ).toMatch(/<li id="[^"]+" words="c1:4-13">/);
        });

        Vitest.it(
            "is a passage of a concept, until it is removed",
            async () => {
                await click("Add the selected text to Greed");
                Vitest.expect(
                    session.document.cellWithId("s1")!.serialize(),
                ).toMatch(/words="[^"]+:c1:4-13"/);

                await click("Remove two three");
                Vitest.expect(
                    session.document.cellWithId("s1")!.serialize(),
                ).toBe(`<!-- cell: salient-concept id="s1" title="Greed" -->`);
            },
        );
    });

    Vitest.describe("finding words", () => {
        Vitest.beforeEach(async () => {
            await open(`<!-- cell: markdown id="c1" -->

One phone, one-off
`);
        });

        Vitest.it("counts every place they stand in", async () => {
            await write("Find", "one");
            Vitest.expect(document.body.textContent).toContain("3 found");
            await click("Whole word");
            Vitest.expect(document.body.textContent).toContain("2 found");
            await click("Match case");
            Vitest.expect(document.body.textContent).toContain("1 found");
        });

        Vitest.it(
            "takes a half-written regular expression for no match",
            async () => {
                await click("Regular expression");
                await write("Find", "(on");
                Vitest.expect(document.body.textContent).toContain("0 found");
            },
        );

        Vitest.it(
            "replaces them all with the words as they are written",
            async () => {
                await write("Find", "one");
                await write("Replace with", "$1");
                await click("Replace all");
                Vitest.expect(session.document.serialize())
                    .toBe(`<!-- cell: markdown id="c1" -->

$1 ph$1, $1-off
`);
            },
        );

        Vitest.it(
            "replaces them by the rule of a regular expression",
            async () => {
                await click("Regular expression");
                await write("Find", "one-(\\w+)");
                await write("Replace with", "$1");
                await click("Replace all");
                Vitest.expect(session.document.serialize())
                    .toBe(`<!-- cell: markdown id="c1" -->

One phone, off
`);
            },
        );
    });
});
