import * as Vitest from "vitest";
import { vi } from "vitest";
import * as MonacoEditorDouble from "../markdown/monaco_editor_double";

import * as React from "react";

import * as AuthorFileSessionManager from "../../../extension/vscode_runtime/author_file_session_manager";
import * as Vscode from "../vscode";
import type * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as Storydoc from "authordoc/storydoc";

vi.mock(
    "monaco-editor/editor/contrib/multicursor/browser/multicursor.js",
    () => ({}),
);
vi.mock("monaco-editor/languages/definitions/markdown/markdown.js", () => ({
    conf: {},
    language: {},
}));
vi.mock("monaco-editor/editor/editor.api", async () =>
    MonacoEditorDouble.monacoEditorApi(),
);

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const DOCUMENT_PATH = "/stories/expat_pet.author";

const listeningForThePage: [string, EventListenerOrEventListenerObject][] = [];

const answersFromTheHost: unknown[] = [];

interface OpenEditor {
    save(): Promise<void>;
    backUpWithoutWaitingForIt(): void;
    theFileChangedOnDisk(): Promise<void>;
    editsRecorded: { undo(): void; redo(): void }[];
    documentText(): string;
    undoTheNewestEdit(): Promise<void>;
    redoTheNewestEdit(): Promise<void>;
    selectTheStoryAnnotation(annotationCellId: string): Promise<void>;
}

async function openEditor(text: string): Promise<OpenEditor> {
    Vscode.files.clear();
    Vscode.files.set(DOCUMENT_PATH, text);
    Vscode.watchersOnTheFiles.length = 0;
    answersFromTheHost.length = 0;
    MonacoEditorDouble.monacoEditorsOnThePage.length = 0;

    const provider = new AuthorFileSessionManager.AuthorFileSessionManager(
        { extensionUri: Vscode.Uri.file("/extension") } as never,
        Vscode.window.createOutputChannel("Authorship") as never,
    );
    const editsRecorded: { undo(): void; redo(): void }[] = [];
    provider.onDidChangeCustomDocument((edit) =>
        editsRecorded.push(edit as unknown as { undo(): void; redo(): void }),
    );
    const session = await provider.openCustomDocument(
        Vscode.Uri.file(DOCUMENT_PATH) as never,
        {} as never,
    );

    let receiveFromThePage: (message: unknown) => void = () => undefined;
    const panel = {
        webview: {
            options: {},
            html: "",
            cspSource: "vscode-resource:",
            asWebviewUri: (uri: unknown) => uri,
            postMessage: (message: unknown) => {
                answersFromTheHost.push(message);
                return Promise.resolve(true);
            },
            onDidReceiveMessage: (listener: (message: unknown) => void) => {
                receiveFromThePage = listener;
                return { dispose: () => undefined };
            },
        },
        onDidDispose: () => ({ dispose: () => undefined }),
        onDidChangeViewState: () => ({ dispose: () => undefined }),
    };
    provider.resolveCustomEditor(session, panel as never);

    document.body.innerHTML = '<div id="author-file-editor-root"></div>';
    (globalThis as Record<string, unknown>).acquireVsCodeApi = () => ({
        postMessage: (message: unknown) => receiveFromThePage(message),
    });
    vi.resetModules();
    for (const [type, listener] of listeningForThePage) {
        window.removeEventListener(type, listener);
    }
    listeningForThePage.length = 0;
    const addEventListenerItself = window.addEventListener.bind(window);
    window.addEventListener = ((
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions,
    ) => {
        listeningForThePage.push([type, listener]);
        addEventListenerItself(type, listener, options);
    }) as typeof window.addEventListener;
    await React.act(async () => {
        await import("../../../extension/webview/cell_types/AuthorFileEditorMarkdownCell");
        await import("../../../extension/webview/webview_command_executor");
    });
    window.addEventListener = addEventListenerItself;
    await settle();

    return {
        editsRecorded,
        documentText: () => session.document.text,
        undoTheNewestEdit: async () => {
            await React.act(async () => {
                editsRecorded[editsRecorded.length - 1]?.undo();
            });
            await settle();
        },
        redoTheNewestEdit: async () => {
            await React.act(async () => {
                editsRecorded[editsRecorded.length - 1]?.redo();
            });
            await settle();
        },
        backUpWithoutWaitingForIt: () => {
            void provider.backupCustomDocument(session, {
                destination: Vscode.Uri.file("/backups/-7220695711"),
            } as never);
        },
        save: async () => {
            await provider.saveCustomDocument(session);
            await settle();
        },
        theFileChangedOnDisk: async () => {
            await Vscode.watchersOnTheFiles[0].theFileChanged();
            await settle();
        },
        selectTheStoryAnnotation: async (annotationCellId: string) => {
            const shownInTheManuscript = document.querySelector(
                `li[data-cell-id="${annotationCellId}"] .author-file-editor-story-annotation-shown-in-the-manuscript`,
            )!;
            await React.act(async () => {
                shownInTheManuscript.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });
            await settle();
        },
    };
}

async function answerTheOldestMessage(): Promise<void> {
    const answer = answersFromTheHost.shift();
    await React.act(async () => {
        window.dispatchEvent(new MessageEvent("message", { data: answer }));
    });
}

async function settle(): Promise<void> {
    for (let pass = 0; pass < 50; pass++) {
        await React.act(async () => {
            await new Promise((settled) => setTimeout(settled, 0));
        });
        if (answersFromTheHost.length === 0) {
            return;
        }
        await answerTheOldestMessage();
    }
}

async function openTheCellForTyping(): Promise<void> {
    await React.act(async () => {
        document
            .querySelector(
                ".author-file-editor-manuscript-pane .markdown-rendered",
            )
            ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
}

function theCellBeingTyped() {
    return MonacoEditorDouble.monacoEditorsOnThePage[
        MonacoEditorDouble.monacoEditorsOnThePage.length - 1
    ];
}

async function typeCharacter(character: string): Promise<void> {
    await typeCharacterWithoutWaitingForTheHost(character);
    await settle();
}

async function typeCharacterWithoutWaitingForTheHost(
    character: string,
): Promise<void> {
    await React.act(async () => {
        theCellBeingTyped().typeCharacter(character);
    });
}

let editor: OpenEditor;

Vitest.beforeEach(async () => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    editor = await openEditor("<!-- cell: markdown -->\n\nThe lantern\n");
    await openTheCellForTyping();
});

Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe("the cursor while the author types in a cell", () => {
    Vitest.it(
        "stays where the author is typing when the host answers a keystroke late",
        async () => {
            await typeCharacterWithoutWaitingForTheHost(" ");
            await typeCharacterWithoutWaitingForTheHost("w");
            await answerTheOldestMessage();
            await typeCharacterWithoutWaitingForTheHost("e");

            await settle();

            Vitest.expect(theCellBeingTyped().getValue()).toBe(
                "The lantern we",
            );
            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(14);
        },
    );

    Vitest.it(
        "keeps the keystroke the author typed while the editor was being backed up",
        async () => {
            await typeCharacterWithoutWaitingForTheHost(" ");
            editor.backUpWithoutWaitingForIt();
            await typeCharacterWithoutWaitingForTheHost("w");

            await settle();

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lantern w");
            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(13);
        },
    );

    Vitest.it(
        "stays where the author is typing when the file is saved as they type",
        async () => {
            await typeCharacter(" ");
            await typeCharacter("w");
            await editor.save();
            await typeCharacter("e");

            await editor.theFileChangedOnDisk();

            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(14);
            Vitest.expect(theCellBeingTyped().getValue()).toBe(
                "The lantern we",
            );
        },
    );

    Vitest.it(
        "stays where the author is typing when they have left a blank line at the end of the cell",
        async () => {
            await typeCharacter("\n");
            await editor.save();

            await editor.theFileChangedOnDisk();

            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(12);
            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lantern\n");
        },
    );
});

Vitest.describe("undoing what the author typed", () => {
    Vitest.it(
        "takes the letter off the page, not only out of the document",
        async () => {
            await typeCharacter("a");

            await editor.undoTheNewestEdit();

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lantern");
            Vitest.expect(editor.documentText()).toContain("The lantern\n");
        },
    );

    Vitest.it(
        "takes back the whole run of typing, and puts it back",
        async () => {
            for (const character of "gers") {
                await typeCharacter(character);
            }
            Vitest.expect(editor.editsRecorded).toHaveLength(1);

            await editor.undoTheNewestEdit();

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lantern");

            await editor.redoTheNewestEdit();

            Vitest.expect(theCellBeingTyped().getValue()).toBe(
                "The lanterngers",
            );
        },
    );

    Vitest.it(
        "puts the cursor back where it stood before a space typed beside another was taken back",
        async () => {
            theCellBeingTyped().putTheCursorAt(3);
            await typeCharacter(" ");

            await editor.undoTheNewestEdit();

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lantern");
            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(3);
        },
    );

    Vitest.it(
        "puts the cursor after a space typed beside another when it is put back",
        async () => {
            theCellBeingTyped().putTheCursorAt(3);
            await typeCharacter(" ");
            await editor.undoTheNewestEdit();

            await editor.redoTheNewestEdit();

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The  lantern");
            Vitest.expect(theCellBeingTyped().cursorOffset()).toBe(4);
        },
    );

    Vitest.it(
        "leaves the page saying what the document says, so the next keystroke follows on",
        async () => {
            await typeCharacter("a");
            await editor.undoTheNewestEdit();

            await typeCharacter("b");

            Vitest.expect(theCellBeingTyped().getValue()).toBe("The lanternb");
            Vitest.expect(editor.documentText()).toContain("The lanternb\n");
        },
    );
});

Vitest.describe("finding in what the author has just typed", () => {
    Vitest.it(
        "marks the match where it stands in the text as typed",
        async () => {
            theCellBeingTyped().putTheCursorAt(0);
            await typeCharacter("A");
            await typeCharacter(" ");
            await React.act(async () => {
                document.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
                );
            });
            const lookedForBox = document.querySelector<HTMLInputElement>(
                'input[aria-label="Find"]',
            )!;
            await React.act(async () => {
                Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    "value",
                )!.set!.call(lookedForBox, "lantern");
                lookedForBox.dispatchEvent(
                    new Event("input", { bubbles: true }),
                );
            });
            await settle();

            Vitest.expect(theCellBeingTyped().marks()).toEqual([
                {
                    range: {
                        from: { lineNumber: 1, column: 7 },
                        to: { lineNumber: 1, column: 14 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "moves the mark along with the words when the author types before them",
        async () => {
            await React.act(async () => {
                document.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
                );
            });
            const lookedForBox = document.querySelector<HTMLInputElement>(
                'input[aria-label="Find"]',
            )!;
            await React.act(async () => {
                Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    "value",
                )!.set!.call(lookedForBox, "lantern");
                lookedForBox.dispatchEvent(
                    new Event("input", { bubbles: true }),
                );
            });
            await settle();

            theCellBeingTyped().putTheCursorAt(0);
            await typeCharacter("A");
            await typeCharacter(" ");

            Vitest.expect(theCellBeingTyped().marks()).toEqual([
                {
                    range: {
                        from: { lineNumber: 1, column: 7 },
                        to: { lineNumber: 1, column: 14 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ]);
        },
    );
});

Vitest.describe("the words of a salient concept while the author types", () => {
    Vitest.it.each([
        {
            edit: "an em dash before them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightBefore: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
            keystrokes: [
                { cursorAt: 18, typed: " " },
                { cursorAt: 20, typed: " " },
            ],
            textAfter: "She waited for him — a Companion knelt—head bowed.",
            highlightAfter: {
                from: { lineNumber: 1, column: 24 },
                to: { lineNumber: 1, column: 51 },
            },
        },
        {
            edit: "a word typed before them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightBefore: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
            keystrokes: [{ cursorAt: 11, typed: "long " }],
            textAfter: "She waited long for him—a Companion knelt—head bowed.",
            highlightAfter: {
                from: { lineNumber: 1, column: 27 },
                to: { lineNumber: 1, column: 54 },
            },
        },
        {
            edit: "an em dash among them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightBefore: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
            keystrokes: [
                { cursorAt: 36, typed: " " },
                { cursorAt: 38, typed: " " },
            ],
            textAfter: "She waited for him—a Companion knelt — head bowed.",
            highlightAfter: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 51 },
            },
        },
        {
            edit: "a word typed among them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightBefore: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
            keystrokes: [{ cursorAt: 31, typed: "slowly " }],
            textAfter:
                "She waited for him—a Companion slowly knelt—head bowed.",
            highlightAfter: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 56 },
            },
        },
        {
            edit: "a sentence typed after them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightBefore: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
            keystrokes: [{ cursorAt: 48, typed: " Then she smiled." }],
            textAfter:
                "She waited for him—a Companion knelt—head bowed. Then she smiled.",
            highlightAfter: {
                from: { lineNumber: 1, column: 22 },
                to: { lineNumber: 1, column: 49 },
            },
        },
    ])(
        "move with the concept's words after $edit",
        async ({
            textBefore,
            highlightBefore,
            keystrokes,
            textAfter,
            highlightAfter,
        }) => {
            editor = await openEditor(
                [
                    '<!-- cell: markdown id="m1" -->',
                    "",
                    textBefore,
                    "",
                    '<!-- cell: salient-concept id="k1" title="The Companion" words="m1:21-48" -->',
                    "",
                    "The man who kneels.",
                    "",
                ].join("\n"),
            );
            await editor.selectTheStoryAnnotation("k1");
            await openTheCellForTyping();

            Vitest.expect(theCellBeingTyped().marks()).toEqual([
                {
                    range: highlightBefore,
                    options: {
                        inlineClassName:
                            "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-0",
                    },
                },
            ]);

            for (const { cursorAt, typed } of keystrokes) {
                theCellBeingTyped().putTheCursorAt(cursorAt);
                await typeCharacter(typed);
            }

            Vitest.expect(theCellBeingTyped().getValue()).toBe(textAfter);
            Vitest.expect(theCellBeingTyped().marks()).toEqual([
                {
                    range: highlightAfter,
                    options: {
                        inlineClassName:
                            "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-0",
                    },
                },
            ]);
        },
    );
});

Vitest.describe("the trajectory of a plot while the author types", () => {
    Vitest.it(
        "moves with the plot's words, each span highlighted in the plot's colour",
        async () => {
            editor = await openEditor(
                [
                    '<!-- cell: markdown id="m1" -->',
                    "",
                    "She waited for him. A Companion knelt.",
                    "",
                    '<!-- cell: plot id="p1" title="The vigil" nodes="n1:m1:0-3" -->',
                    "",
                    "She keeps watch.",
                    "",
                    '<!-- cell: plot id="p2" title="The Companion" nodes="n1:m1:22-38, n2:m1:0-14" edges="e1:n1>n2" -->',
                    "",
                    "He kneels before her.",
                    "",
                ].join("\n"),
            );
            await editor.selectTheStoryAnnotation("p2");
            await openTheCellForTyping();
            theCellBeingTyped().putTheCursorAt(0);
            await typeCharacter("So ");

            const marksDrawn = theCellBeingTyped().marks();
            Vitest.expect(marksDrawn).toEqual([
                {
                    range: {
                        from: { lineNumber: 1, column: 26 },
                        to: { lineNumber: 1, column: 42 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-1",
                    },
                },
                {
                    range: {
                        from: { lineNumber: 1, column: 4 },
                        to: { lineNumber: 1, column: 18 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-1",
                    },
                },
            ]);
        },
    );
});

Vitest.describe("the words found while the author types", () => {
    Vitest.it.each([
        {
            edit: "an em dash before them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightsBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
            keystrokes: [
                { cursorAt: 18, typed: " " },
                { cursorAt: 20, typed: " " },
            ],
            textAfter: "She waited for him — a Companion knelt—head bowed.",
            highlightsAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 24 },
                        to: { lineNumber: 1, column: 50 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
        },
        {
            edit: "a word typed before them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightsBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 11, typed: "long " }],
            textAfter: "She waited long for him—a Companion knelt—head bowed.",
            highlightsAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 27 },
                        to: { lineNumber: 1, column: 53 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
        },
        {
            edit: "an em dash among them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightsBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
            keystrokes: [
                { cursorAt: 36, typed: " " },
                { cursorAt: 38, typed: " " },
            ],
            textAfter: "She waited for him—a Companion knelt — head bowed.",
            highlightsAfter: [],
        },
        {
            edit: "a word typed among them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightsBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 31, typed: "slowly " }],
            textAfter:
                "She waited for him—a Companion slowly knelt—head bowed.",
            highlightsAfter: [],
        },
        {
            edit: "a sentence typed after them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            highlightsBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 48, typed: " Then she smiled." }],
            textAfter:
                "She waited for him—a Companion knelt—head bowed. Then she smiled.",
            highlightsAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "author-file-editor-find-match author-file-editor-find-match-current",
                    },
                },
            ],
        },
    ])(
        "move with the found words after $edit",
        async ({
            textBefore,
            highlightsBefore,
            keystrokes,
            textAfter,
            highlightsAfter,
        }) => {
            editor = await openEditor(
                ['<!-- cell: markdown id="m1" -->', "", textBefore, ""].join(
                    "\n",
                ),
            );
            await openTheCellForTyping();
            await React.act(async () => {
                document.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
                );
            });
            const lookedForBox = document.querySelector<HTMLInputElement>(
                'input[aria-label="Find"]',
            )!;
            await React.act(async () => {
                Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    "value",
                )!.set!.call(lookedForBox, "Companion knelt—head bowed");
                lookedForBox.dispatchEvent(
                    new Event("input", { bubbles: true }),
                );
            });
            await settle();

            Vitest.expect(theCellBeingTyped().marks()).toEqual(
                highlightsBefore,
            );

            for (const { cursorAt, typed } of keystrokes) {
                theCellBeingTyped().putTheCursorAt(cursorAt);
                await typeCharacter(typed);
            }

            Vitest.expect(theCellBeingTyped().getValue()).toBe(textAfter);
            Vitest.expect(theCellBeingTyped().marks()).toEqual(highlightsAfter);
        },
    );
});

Vitest.describe("the prose errors marked while the author types", () => {
    Vitest.afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    Vitest.it.each([
        {
            edit: "an em dash before them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            marksBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
            keystrokes: [
                { cursorAt: 18, typed: " " },
                { cursorAt: 20, typed: " " },
            ],
            textAfter: "She waited for him — a Companion knelt—head bowed.",
            marksAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 24 },
                        to: { lineNumber: 1, column: 50 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
        },
        {
            edit: "a word typed before them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            marksBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 11, typed: "long " }],
            textAfter: "She waited long for him—a Companion knelt—head bowed.",
            marksAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 27 },
                        to: { lineNumber: 1, column: 53 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
        },
        {
            edit: "an em dash among them spaced apart",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            marksBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
            keystrokes: [
                { cursorAt: 36, typed: " " },
                { cursorAt: 38, typed: " " },
            ],
            textAfter: "She waited for him—a Companion knelt — head bowed.",
            marksAfter: [],
        },
        {
            edit: "a word typed among them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            marksBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 31, typed: "slowly " }],
            textAfter:
                "She waited for him—a Companion slowly knelt—head bowed.",
            marksAfter: [],
        },
        {
            edit: "a sentence typed after them",
            textBefore: "She waited for him—a Companion knelt—head bowed.",
            marksBefore: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
            keystrokes: [{ cursorAt: 48, typed: " Then she smiled." }],
            textAfter:
                "She waited for him—a Companion knelt—head bowed. Then she smiled.",
            marksAfter: [
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 48 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-mark markdown-editor-mark-style",
                    },
                },
            ],
        },
    ])(
        "move with the marked words after $edit",
        async ({
            textBefore,
            marksBefore,
            keystrokes,
            textAfter,
            marksAfter,
        }) => {
            editor = await openEditor(
                ['<!-- cell: markdown id="m1" -->', "", textBefore, ""].join(
                    "\n",
                ),
            );
            vi.stubGlobal("fetch", (url: string) =>
                Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve(
                            url.includes("/check/errors/status")
                                ? {
                                      running: false,
                                      error: null,
                                      findings: [
                                          {
                                              cellId: "m1",
                                              startCharacterOffsetInCell: 21,
                                              endCharacterOffsetInCell: 47,
                                              wordsInTheCell:
                                                  "Companion knelt—head bowed",
                                              isVisible: true,
                                              ruleThatFoundTheError:
                                                  "filter-word",
                                              isAnErrorOf: "style",
                                              reasonForError:
                                                  "It reports rather than shows.",
                                              correctVersion: "",
                                          },
                                      ],
                                  }
                                : { id: "job-1" },
                        ),
                }),
            );
            vi.useFakeTimers();
            await React.act(async () => {
                document
                    .querySelector<HTMLButtonElement>(
                        'button[aria-label="Check Prose — read the whole document for faults of usage and style"]',
                    )!
                    .click();
            });
            await vi.runAllTimersAsync();
            vi.useRealTimers();
            await settle();
            await openTheCellForTyping();

            Vitest.expect(theCellBeingTyped().marks()).toEqual(marksBefore);

            for (const { cursorAt, typed } of keystrokes) {
                theCellBeingTyped().putTheCursorAt(cursorAt);
                await typeCharacter(typed);
            }

            Vitest.expect(theCellBeingTyped().getValue()).toBe(textAfter);
            Vitest.expect(theCellBeingTyped().marks()).toEqual(marksAfter);
        },
    );
});

Vitest.describe("a salient concept's cell beside the manuscript", () => {
    Vitest.it(
        "highlights the concept's words in the manuscript once the author asks it to",
        async () => {
            editor = await openEditor(
                [
                    '<!-- cell: markdown id="m1" -->',
                    "",
                    "She waited for him—a Companion knelt—head bowed.",
                    "",
                    '<!-- cell: salient-concept id="k1" title="The Companion" words="m1:21-48" -->',
                    "",
                    "The man who kneels.",
                    "",
                ].join("\n"),
            );
            const shownInTheManuscript = document.querySelector(
                ".author-file-editor-story-annotation-shown-in-the-manuscript",
            )!;

            await React.act(async () => {
                shownInTheManuscript.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });
            await settle();
            await openTheCellForTyping();

            Vitest.expect(theCellBeingTyped().marks()).toEqual([
                {
                    range: {
                        from: { lineNumber: 1, column: 22 },
                        to: { lineNumber: 1, column: 49 },
                    },
                    options: {
                        inlineClassName:
                            "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-0",
                    },
                },
            ]);
        },
    );

    Vitest.it(
        "gives the concept the words the author selected in the manuscript",
        async () => {
            editor = await openEditor(
                [
                    '<!-- cell: markdown id="m1" -->',
                    "",
                    "She waited for him.",
                    "",
                    '<!-- cell: salient-concept id="k1" title="Waiting" -->',
                    "",
                    "Time spent for someone.",
                    "",
                ].join("\n"),
            );
            await openTheCellForTyping();
            await React.act(async () => {
                theCellBeingTyped().select(4, 10);
            });
            await settle();
            const assign = document.querySelector(
                ".author-file-editor-metadata-pane .author-file-editor-story-annotation-assign",
            )!;

            await React.act(async () => {
                assign.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });
            await settle();

            const concept = Storydoc.Document.deserialize(
                editor.documentText(),
            ).cellWithId("k1") as SalientConceptCell.SalientConceptCell;
            Vitest.expect(
                concept.references.map((reference) => reference.storyWordRange),
            ).toEqual([new StoryWordRange.StoryWordRange("m1", 4, 10)]);
        },
    );
});
