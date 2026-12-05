import * as Vitest from "vitest";
import { vi } from "vitest";
import * as MonacoEditorDouble from "./monaco_editor_double";
import * as MarkdownEditor from "../../../extension/webview/markdown/MarkdownEditor";
import * as MarkdownEditorMediator from "../../../extension/webview/markdown/MarkdownEditorMediator";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import type * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";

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

let root: ReactDomClient.Root;

function emptyBody(): HTMLElement {
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    return container;
}

function committedSpy() {
    return vi.fn();
}

async function mount(
    markdown: string,
    onMarkdownCommitted = committedSpy(),
): Promise<ReturnType<typeof committedSpy>> {
    root = ReactDomClient.createRoot(emptyBody());
    await render(markdown, onMarkdownCommitted);
    return onMarkdownCommitted;
}

async function render(
    markdown: string,
    onMarkdownCommitted: ReturnType<typeof committedSpy>,
    timesTheHostWroteIt = 0,
): Promise<void> {
    await React.act(async () => {
        root.render(
            <MarkdownEditorMediator.MarkdownEditorMediator
                onEditingTheCell={() => undefined}
            >
                <MarkdownEditor.MarkdownEditor
                    cellId="c1"
                    markdown={markdown}
                    timesTheHostWroteIt={timesTheHostWroteIt}
                    onMarkdownCommitted={onMarkdownCommitted}
                >
                    {(text) => <div className="rendered">{text}</div>}
                </MarkdownEditor.MarkdownEditor>
            </MarkdownEditorMediator.MarkdownEditorMediator>,
        );
    });
}

async function mountAll(
    editors: { markdown: string; committed: ReturnType<typeof committedSpy> }[],
): Promise<void> {
    root = ReactDomClient.createRoot(emptyBody());
    await React.act(async () => {
        root.render(
            <MarkdownEditorMediator.MarkdownEditorMediator
                onEditingTheCell={() => undefined}
            >
                {editors.map((editor, editorIndex) => (
                    <MarkdownEditor.MarkdownEditor
                        key={editorIndex}
                        cellId={`c${editorIndex}`}
                        markdown={editor.markdown}
                        onMarkdownCommitted={editor.committed}
                    >
                        {(text) => <div className="rendered">{text}</div>}
                    </MarkdownEditor.MarkdownEditor>
                ))}
            </MarkdownEditorMediator.MarkdownEditorMediator>,
        );
    });
}

function rendered(): HTMLElement | null {
    return document.querySelector(".rendered");
}

function renderedMarkdown(): string[] {
    return [...document.querySelectorAll(".rendered")].map(
        (node) => node.textContent ?? "",
    );
}

function openEditor(): HTMLElement | null {
    return document.querySelector("[data-monaco='open']");
}

function openEditorCount(): number {
    return document.querySelectorAll("[data-monaco='open']").length;
}

async function doubleClick(node: Element | null | undefined): Promise<void> {
    await React.act(async () => {
        node?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
}

async function doubleClickRendered(): Promise<void> {
    await doubleClick(rendered());
}

async function doubleClickRenderedMarkdown(markdown: string): Promise<void> {
    await doubleClick(
        [...document.querySelectorAll(".rendered")].find(
            (node) => node.textContent === markdown,
        ),
    );
}

function latestEditor() {
    return MonacoEditorDouble.monacoEditorsOnThePage[
        MonacoEditorDouble.monacoEditorsOnThePage.length - 1
    ];
}

async function typeIntoEditor(markdown: string): Promise<void> {
    await React.act(async () => {
        latestEditor().type(markdown);
    });
}

async function typeCharacterIntoEditor(character: string): Promise<void> {
    await React.act(async () => {
        latestEditor().typeCharacter(character);
    });
}

async function putTheCursorAt(offset: number): Promise<void> {
    await React.act(async () => {
        latestEditor().putTheCursorAt(offset);
    });
}

async function whereTheCursorStandsAfter(
    shown: string,
    stoodAt: number,
    wanted: string,
): Promise<number> {
    const committed = committedSpy();
    await mount(shown, committed);
    await doubleClickRendered();
    await putTheCursorAt(stoodAt);

    await render(wanted, committed, 1);

    return latestEditor().cursorOffset();
}

async function pressEscape(): Promise<void> {
    await React.act(async () => {
        window.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
    });
}

async function clickSomethingElse(): Promise<void> {
    await React.act(async () => {
        document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
}

Vitest.beforeEach(() => {
    MonacoEditorDouble.monacoEditorsOnThePage.length = 0;
});

Vitest.describe("markdown that is not being edited", () => {
    Vitest.it("hands the child the markdown to render", async () => {
        await mount("The lantern.");

        Vitest.expect(rendered()?.textContent).toBe("The lantern.");
        Vitest.expect(openEditor()).toBeNull();
    });

    Vitest.it(
        "renders the markdown itself when there is no child",
        async () => {
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="# The lantern"
                            onMarkdownCommitted={committedSpy()}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });

            Vitest.expect(
                document.querySelector(".markdown-rendered h1")?.textContent,
            ).toBe("The lantern");
        },
    );
});

Vitest.describe("opening the editor", () => {
    Vitest.it(
        "replaces the rendered markdown with an editor on a double click",
        async () => {
            await mount("The lantern.");

            await doubleClickRendered();

            Vitest.expect(rendered()).toBeNull();
            Vitest.expect(openEditor()).not.toBeNull();
        },
    );

    Vitest.it("opens the editor on the markdown it was given", async () => {
        await mount("The lantern.");

        await doubleClickRendered();

        Vitest.expect(
            MonacoEditorDouble.monacoEditorsOnThePage[0].getValue(),
        ).toBe("The lantern.");
    });
});

Vitest.describe("editing", () => {
    Vitest.it("commits what was typed and stays open", async () => {
        const committed = await mount("The lantern.");
        await doubleClickRendered();

        await typeIntoEditor("The lantern had gone out.");

        Vitest.expect(committed).toHaveBeenCalledWith(
            "The lantern had gone out.",
        );
        Vitest.expect(openEditor()).not.toBeNull();
    });

    Vitest.it(
        "commits every change, so that none of them waits on the next",
        async () => {
            const committed = await mount("The lantern.");
            await doubleClickRendered();

            await typeIntoEditor("The lantern had");
            await typeIntoEditor("The lantern had gone out.");

            Vitest.expect(committed.mock.calls).toEqual([
                ["The lantern had"],
                ["The lantern had gone out."],
            ]);
        },
    );

    Vitest.it("stays open when something else is clicked once", async () => {
        await mount("The lantern.");
        await doubleClickRendered();

        await clickSomethingElse();

        Vitest.expect(openEditor()).not.toBeNull();
    });
});

Vitest.describe("closing the editor", () => {
    Vitest.it("renders what was typed when escape is pressed", async () => {
        const committed = await mount("The lantern.");
        await doubleClickRendered();

        await typeIntoEditor("The lantern had gone out.");
        await pressEscape();

        Vitest.expect(committed).toHaveBeenCalledWith(
            "The lantern had gone out.",
        );
        Vitest.expect(openEditor()).toBeNull();
        Vitest.expect(rendered()?.textContent).toBe(
            "The lantern had gone out.",
        );
    });

    Vitest.it("closes on escape after the editor has lost focus", async () => {
        const committed = await mount("The lantern.");
        await doubleClickRendered();
        await typeIntoEditor("The lantern had gone out.");

        await clickSomethingElse();
        await pressEscape();

        Vitest.expect(openEditor()).toBeNull();
        Vitest.expect(committed).toHaveBeenCalledWith(
            "The lantern had gone out.",
        );
    });
});

Vitest.describe(
    "the host answering a keystroke later than the author typed it",
    () => {
        const whatTheEditorReported: string[] = [];
        let reporting: ReturnType<typeof committedSpy>;

        Vitest.beforeEach(async () => {
            whatTheEditorReported.length = 0;
            reporting = vi.fn((markdown: string) => {
                whatTheEditorReported.push(markdown);
            });

            await mount("", reporting);
            await doubleClickRendered();
            await typeIntoEditor("a");
            await typeIntoEditor("ab");
        });

        Vitest.it(
            "answers each message the page sent, and is sent each answer back",
            async () => {
                for (let answer = 0; answer < 6; answer++) {
                    await render(
                        whatTheEditorReported[answer] ??
                            whatTheEditorReported[
                                whatTheEditorReported.length - 1
                            ],
                        reporting,
                    );
                }

                Vitest.expect(whatTheEditorReported).toEqual(["a", "ab"]);
            },
        );
    },
);

Vitest.describe("markdown that changes underneath the editor", () => {
    Vitest.it("follows the new markdown while the editor is open", async () => {
        const committed = committedSpy();
        await mount("The lantern.", committed);
        await doubleClickRendered();

        await render("The lantern had gone out.", committed, 1);

        Vitest.expect(
            MonacoEditorDouble.monacoEditorsOnThePage[0].getValue(),
        ).toBe("The lantern had gone out.");
    });
});

Vitest.describe(
    "where the cursor stands when the text changes underneath the author",
    () => {
        const A_SENTENCE = "The lantern went out.";

        Vitest.it(
            "stands exactly where it stood when the new text is the same length",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        8,
                        "The lantern came out.",
                    ),
                ).toBe(8);
            },
        );

        Vitest.it(
            "keeps its place in the words before it when the text grows after it",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        16,
                        "The lantern went out into the night.",
                    ),
                ).toBe(16);
            },
        );

        Vitest.it(
            "keeps its place in the words before it when the text shrinks after it",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        16,
                        "The lantern went",
                    ),
                ).toBe(16);
            },
        );

        Vitest.it(
            "follows the words it stood behind when the text grows before it",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        16,
                        "In the end, The lantern went out.",
                    ),
                ).toBe(28);
            },
        );

        Vitest.it(
            "stands where it stood in proportion when the words before it were themselves rewritten",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        16,
                        "In the end the lantern went out.",
                    ),
                ).toBe(24);
            },
        );

        Vitest.it(
            "stands where it stood in proportion when the text is nothing like it was",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        10,
                        "Something else.",
                    ),
                ).toBe(7);
            },
        );

        Vitest.it("stands at the start of an emptied cell", async () => {
            Vitest.expect(
                await whereTheCursorStandsAfter(A_SENTENCE, 10, ""),
            ).toBe(0);
        });

        Vitest.it(
            "stands at the end when the author was at the end and the text was replaced",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        A_SENTENCE.length,
                        "A different sentence altogether.",
                    ),
                ).toBe(32);
            },
        );

        Vitest.it(
            "stands at the start when the author was at the start",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        A_SENTENCE,
                        0,
                        "The lantern went out into the night.",
                    ),
                ).toBe(0);
            },
        );

        Vitest.it(
            "takes the nearer of two places the same words stand in",
            async () => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(
                        "one two one two",
                        7,
                        "one two one two three",
                    ),
                ).toBe(15);
            },
        );

        Vitest.it.each([
            {
                edit: "a space typed beside another is taken back",
                shown: "The  lantern",
                stoodAt: 4,
                wanted: "The lantern",
                standsAt: 3,
            },
            {
                edit: "a space typed beside another is put back",
                shown: "The lantern",
                stoodAt: 3,
                wanted: "The  lantern",
                standsAt: 4,
            },
            {
                edit: "a letter typed before the same letter is taken back",
                shown: "abcc",
                stoodAt: 3,
                wanted: "abc",
                standsAt: 2,
            },
            {
                edit: "a word typed is taken back",
                shown: "The old lantern",
                stoodAt: 8,
                wanted: "The lantern",
                standsAt: 4,
            },
            {
                edit: "the words after it are taken away",
                shown: "The lantern went out.",
                stoodAt: 11,
                wanted: "The lantern",
                standsAt: 11,
            },
        ])(
            "stands where the text was changed when $edit",
            async ({ shown, stoodAt, wanted, standsAt }) => {
                Vitest.expect(
                    await whereTheCursorStandsAfter(shown, stoodAt, wanted),
                ).toBe(standsAt);
            },
        );

        Vitest.it("never stands past the end of a shorter text", async () => {
            Vitest.expect(
                await whereTheCursorStandsAfter(
                    A_SENTENCE,
                    A_SENTENCE.length,
                    "x",
                ),
            ).toBe(1);
        });
    },
);

Vitest.describe("two editors", () => {
    Vitest.it("opens the one that was double clicked", async () => {
        await mountAll([
            { markdown: "The lantern.", committed: committedSpy() },
            { markdown: "The night.", committed: committedSpy() },
        ]);

        await doubleClickRenderedMarkdown("The night.");

        Vitest.expect(openEditorCount()).toBe(1);
        Vitest.expect(renderedMarkdown()).toEqual(["The lantern."]);
    });

    Vitest.it("closes the first when the second is opened", async () => {
        await mountAll([
            { markdown: "The lantern.", committed: committedSpy() },
            { markdown: "The night.", committed: committedSpy() },
        ]);

        await doubleClickRenderedMarkdown("The lantern.");
        await doubleClickRenderedMarkdown("The night.");

        Vitest.expect(openEditorCount()).toBe(1);
        Vitest.expect(renderedMarkdown()).toEqual(["The lantern."]);
    });

    Vitest.it(
        "has nothing left to commit on the way out, every change having been committed as it was typed",
        async () => {
            const lantern = committedSpy();
            await mountAll([
                { markdown: "The lantern.", committed: lantern },
                { markdown: "The night.", committed: committedSpy() },
            ]);

            await doubleClickRenderedMarkdown("The lantern.");
            await typeIntoEditor("The lantern had gone out.");
            await doubleClickRenderedMarkdown("The night.");

            Vitest.expect(lantern.mock.calls).toEqual([
                ["The lantern had gone out."],
            ]);
        },
    );
});

Vitest.describe("what the checks found in the prose being written", () => {
    const REPEATED: CheckProse.ProseCheckError = {
        cellId: "c1",
        startCharacterOffsetInCell: 10,
        endCharacterOffsetInCell: 19,
        wordsInTheCell: "very very",
        isVisible: true,
        ruleThatFoundTheError: "echo",
        isAnErrorOf: "style",
        reasonForError: "“very very” says it twice.",
        correctVersion: "very",
    };

    async function openEditorWithMarks(
        onFixAsked = vi.fn(),
    ): Promise<ReturnType<typeof vi.fn>> {
        root = ReactDomClient.createRoot(emptyBody());
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator
                    onEditingTheCell={() => undefined}
                >
                    <MarkdownEditor.MarkdownEditor
                        cellId="c1"
                        markdown="It was very very late."
                        errors={[REPEATED]}
                        onFixAsked={onFixAsked}
                        onMarkdownCommitted={committedSpy()}
                    >
                        {(text) => <div className="rendered">{text}</div>}
                    </MarkdownEditor.MarkdownEditor>
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
        await doubleClickRendered();
        return onFixAsked;
    }

    async function pointAt(offset: number | null): Promise<void> {
        await React.act(async () => {
            latestEditor().point(offset);
        });
    }

    function tooltip(): HTMLElement | null {
        return document.querySelector(".linter-tooltip");
    }

    Vitest.it("underlines the words it was found in", async () => {
        await openEditorWithMarks();

        Vitest.expect(latestEditor().marks()).toEqual([
            {
                range: {
                    from: { lineNumber: 1, column: 11 },
                    to: { lineNumber: 1, column: 20 },
                },
                options: {
                    inlineClassName:
                        "markdown-editor-mark markdown-editor-mark-style",
                },
            },
        ]);
    });

    Vitest.it(
        "says what it found when the pointer stops on the underline",
        async () => {
            await openEditorWithMarks();

            await pointAt(12);

            Vitest.expect(tooltip()?.textContent).toContain("says it twice");
        },
    );

    Vitest.it(
        "keeps the tooltip up while the pointer is on it, however it got there",
        async () => {
            await openEditorWithMarks();

            await pointAt(12);
            await React.act(async () => {
                tooltip()!.parentElement!.dispatchEvent(
                    new MouseEvent("mouseover", { bubbles: true }),
                );
            });
            await React.act(async () => {
                latestEditor().pointAway();
                await new Promise((over) => setTimeout(over, 250));
            });

            Vitest.expect(tooltip()).not.toBeNull();
        },
    );

    Vitest.it(
        "takes the tooltip away when the pointer leaves the editor",
        async () => {
            await openEditorWithMarks();

            await pointAt(12);
            await React.act(async () => {
                latestEditor().pointAway();
                await new Promise((over) => setTimeout(over, 250));
            });

            Vitest.expect(tooltip()).toBeNull();
        },
    );

    Vitest.it(
        "says nothing when the pointer is on prose it had no quarrel with",
        async () => {
            await openEditorWithMarks();

            await pointAt(2);
            await React.act(async () => {
                await new Promise((over) => setTimeout(over, 250));
            });

            Vitest.expect(tooltip()).toBeNull();
        },
    );

    Vitest.it(
        "offers nothing to press when the check had no answer to give",
        async () => {
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="It was very very late."
                            errors={[{ ...REPEATED, correctVersion: "" }]}
                            onFixAsked={vi.fn()}
                            onMarkdownCommitted={committedSpy()}
                        >
                            {(text) => <div className="rendered">{text}</div>}
                        </MarkdownEditor.MarkdownEditor>
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });
            await doubleClickRendered();

            await pointAt(12);

            Vitest.expect(tooltip()?.textContent).toContain("says it twice");
            Vitest.expect(
                document.querySelector(".linter-tooltip-fix"),
            ).toBeNull();
        },
    );

    Vitest.it(
        "asks for the fault under the pointer to be put right",
        async () => {
            const onFixAsked = await openEditorWithMarks();
            await pointAt(12);

            await React.act(async () => {
                document
                    .querySelector(".linter-tooltip-fix")!
                    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
            });

            Vitest.expect(onFixAsked).toHaveBeenCalledWith(REPEATED);
        },
    );
});

Vitest.describe("selecting text", () => {
    Vitest.it(
        "says where the selection starts and ends in the markdown",
        async () => {
            const selected = vi.fn();
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="The lantern had gone out."
                            onMarkdownCommitted={committedSpy()}
                            onTextSelected={selected}
                        >
                            {(text) => <div className="rendered">{text}</div>}
                        </MarkdownEditor.MarkdownEditor>
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });
            await doubleClickRendered();

            await React.act(async () => {
                latestEditor().select(4, 11);
            });

            Vitest.expect(selected).toHaveBeenCalledWith(4, 11);
        },
    );
});

Vitest.describe("selecting text in the rendered markdown", () => {
    async function mountRendered(
        markdown: string,
        selected: ReturnType<typeof vi.fn>,
    ): Promise<HTMLElement> {
        root = ReactDomClient.createRoot(emptyBody());
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator
                    onEditingTheCell={() => undefined}
                >
                    <MarkdownEditor.MarkdownEditor
                        cellId="c1"
                        markdown={markdown}
                        onMarkdownCommitted={committedSpy()}
                        onTextSelected={selected}
                    />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
        return document.querySelector(".markdown-rendered")!;
    }

    async function selectInTheRenderedText(
        rendered: HTMLElement,
        from: string,
        to: string,
    ): Promise<void> {
        const textNodes: Text[] = [];
        const walking = document.createTreeWalker(
            rendered,
            NodeFilter.SHOW_TEXT,
        );
        while (walking.nextNode()) {
            textNodes.push(walking.currentNode as Text);
        }
        const startsIn = textNodes.find((node) => node.data.includes(from))!;
        const endsIn = textNodes.find((node) => node.data.includes(to))!;
        const range = document.createRange();
        range.setStart(startsIn, startsIn.data.indexOf(from));
        range.setEnd(endsIn, endsIn.data.indexOf(to) + to.length);
        await React.act(async () => {
            document.getSelection()!.removeAllRanges();
            document.getSelection()!.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
    }

    Vitest.it(
        "says which words of the markdown the selection touches",
        async () => {
            const selected = vi.fn();
            const rendered = await mountRendered(
                "She saw **the** door.",
                selected,
            );

            await selectInTheRenderedText(rendered, "the", "do");

            Vitest.expect(selected).toHaveBeenLastCalledWith(8, 21);
        },
    );

    Vitest.it(
        "keeps the rendered text, and so the selection, when the page is drawn again",
        async () => {
            const selected = vi.fn();
            const rendered = await mountRendered("She saw the door.", selected);
            const textSelectedIn = rendered.querySelector("p")!.firstChild!;

            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="She saw the door."
                            onMarkdownCommitted={committedSpy()}
                            onTextSelected={vi.fn()}
                            highlights={[]}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });

            Vitest.expect(textSelectedIn.isConnected).toBe(true);
        },
    );

    Vitest.it(
        "finds the words past markdown that renders no words",
        async () => {
            const selected = vi.fn();
            const rendered = await mountRendered(
                "1. She saw the door.\n2. He heard the bell.",
                selected,
            );

            await selectInTheRenderedText(rendered, "heard", "heard");

            Vitest.expect(selected).toHaveBeenLastCalledWith(27, 32);
        },
    );
});

Vitest.describe("the words of a salient concept", () => {
    const THE_DOOR_HIGHLIGHTED = [
        {
            startCharacterOffsetInCell: 8,
            endCharacterOffsetInCell: 21,
            highlightColor: 1,
            emphasized: false,
        },
    ];

    async function mountHighlighted(): Promise<void> {
        root = ReactDomClient.createRoot(emptyBody());
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator
                    onEditingTheCell={() => undefined}
                >
                    <MarkdownEditor.MarkdownEditor
                        cellId="c1"
                        markdown="She saw **the** door."
                        onMarkdownCommitted={committedSpy()}
                        storyTextHighlights={THE_DOOR_HIGHLIGHTED}
                    />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
    }

    Vitest.it(
        "are highlighted in the rendered text, in the concept's colour",
        async () => {
            const highlights = new Map<string, Set<Range>>();
            vi.stubGlobal("Highlight", Set);
            vi.stubGlobal("CSS", { highlights });

            await mountHighlighted();

            Vitest.expect(
                [
                    ...(highlights.get(
                        "markdown-editor-story-text-highlight-1",
                    ) ?? []),
                ].map((range) => range.toString()),
            ).toEqual(["the door."]);
            vi.unstubAllGlobals();
        },
    );

    Vitest.it(
        "are highlighted in the editor, in the concept's colour",
        async () => {
            await mountHighlighted();
            await doubleClick(document.querySelector(".markdown-rendered"));

            Vitest.expect(latestEditor().marks()).toContainEqual({
                range: {
                    from: { lineNumber: 1, column: 9 },
                    to: { lineNumber: 1, column: 22 },
                },
                options: {
                    inlineClassName:
                        "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-1",
                },
            });
        },
    );
});

Vitest.describe("story text highlighted with emphasis", () => {
    const THE_DOOR_EMPHASIZED = [
        {
            startCharacterOffsetInCell: 8,
            endCharacterOffsetInCell: 21,
            highlightColor: 1,
            emphasized: true,
        },
    ];

    async function mountEmphasized(): Promise<void> {
        root = ReactDomClient.createRoot(emptyBody());
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator
                    onEditingTheCell={() => undefined}
                >
                    <MarkdownEditor.MarkdownEditor
                        cellId="c1"
                        markdown="She saw **the** door."
                        onMarkdownCommitted={committedSpy()}
                        storyTextHighlights={THE_DOOR_EMPHASIZED}
                    />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
    }

    Vitest.it(
        "is highlighted in the rendered text with the emphasized shade of its colour",
        async () => {
            const highlights = new Map<string, Set<Range>>();
            vi.stubGlobal("Highlight", Set);
            vi.stubGlobal("CSS", { highlights });

            await mountEmphasized();

            const emphasized = [
                ...(highlights.get(
                    "markdown-editor-story-text-highlight-emphasized-1",
                ) ?? []),
            ].map((range) => range.toString());
            Vitest.expect(emphasized).toEqual(["the door."]);
            vi.unstubAllGlobals();
        },
    );

    Vitest.it(
        "is highlighted in the editor with the emphasized shade of its colour",
        async () => {
            await mountEmphasized();
            await doubleClick(document.querySelector(".markdown-rendered"));

            const marksDrawn = latestEditor().marks();
            Vitest.expect(marksDrawn).toContainEqual({
                range: {
                    from: { lineNumber: 1, column: 9 },
                    to: { lineNumber: 1, column: 22 },
                },
                options: {
                    inlineClassName:
                        "markdown-editor-story-text-highlight markdown-editor-story-text-highlight-emphasized markdown-editor-story-text-highlight-1",
                },
            });
        },
    );
});

Vitest.describe("clicking the text", () => {
    Vitest.it.each([
        {
            clicked: "inside a word",
            markdown: "She saw **the** door.",
            textDrawn: 0,
            caretAt: 5,
            clickedAt: 4,
        },
        {
            clicked: "on the first letter of a word",
            markdown: "She saw **the** door.",
            textDrawn: 2,
            caretAt: 1,
            clickedAt: 16,
        },
        {
            clicked: "just past the last letter of a word",
            markdown: "She saw **the** door.",
            textDrawn: 0,
            caretAt: 7,
            clickedAt: 4,
        },
        {
            clicked: "inside a word drawn bold",
            markdown: "She saw **the** door.",
            textDrawn: 1,
            caretAt: 1,
            clickedAt: 8,
        },
        {
            clicked: "past the end of the line",
            markdown: "She saw **the** door.",
            textDrawn: 2,
            caretAt: 6,
            clickedAt: 16,
        },
        {
            clicked: "between two spaces after a word",
            markdown: "She saw  the door.",
            textDrawn: 0,
            caretAt: 8,
            clickedAt: 8,
        },
    ])(
        "says which word of the markdown the author clicked $clicked",
        async ({ markdown, textDrawn, caretAt, clickedAt }) => {
            const clicked = vi.fn();
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown={markdown}
                            onMarkdownCommitted={committedSpy()}
                            onTextClicked={clicked}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });
            const rendered = document.querySelector(".markdown-rendered")!;
            const textNodes: Text[] = [];
            const walking = document.createTreeWalker(
                rendered,
                NodeFilter.SHOW_TEXT,
            );
            while (walking.nextNode()) {
                textNodes.push(walking.currentNode as Text);
            }
            const caret = document.createRange();
            caret.setStart(textNodes[textDrawn], caretAt);
            caret.collapse(true);

            await React.act(async () => {
                document.getSelection()!.removeAllRanges();
                document.getSelection()!.addRange(caret);
                rendered.dispatchEvent(
                    new MouseEvent("click", { bubbles: true }),
                );
            });

            Vitest.expect(clicked).toHaveBeenCalledWith(clickedAt);
        },
    );

    Vitest.it(
        "says where in the markdown the author clicked while typing",
        async () => {
            const clicked = vi.fn();
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="She saw the door."
                            onMarkdownCommitted={committedSpy()}
                            onTextClicked={clicked}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });
            await doubleClick(document.querySelector(".markdown-rendered"));

            await React.act(async () => {
                latestEditor().click(12);
            });

            Vitest.expect(clicked).toHaveBeenCalledWith(12);
        },
    );
});

Vitest.describe("where an editor draws its text", () => {
    function SaysWhereTheDoorIsDrawn() {
        const { whereTheTextIsDrawn, timesTheEditorsWereDrawn } =
            MarkdownEditorMediator.useWhereTheMarkdownEditorsDrawTheirText();
        const doorDrawnAt = whereTheTextIsDrawn("c1", 12, 16);
        return (
            <div
                className="test-door-drawn-at"
                data-times-drawn={timesTheEditorsWereDrawn}
                data-drawn-at={JSON.stringify(doorDrawnAt)}
            />
        );
    }

    Vitest.it("is where the editor the author types in draws it", async () => {
        root = ReactDomClient.createRoot(emptyBody());
        await React.act(async () => {
            root.render(
                <MarkdownEditorMediator.MarkdownEditorMediator
                    onEditingTheCell={() => undefined}
                >
                    <MarkdownEditor.MarkdownEditor
                        cellId="c1"
                        markdown="She saw the door."
                        onMarkdownCommitted={committedSpy()}
                    />
                    <SaysWhereTheDoorIsDrawn />
                </MarkdownEditorMediator.MarkdownEditorMediator>,
            );
        });
        await doubleClick(document.querySelector(".markdown-rendered"));

        const doorDrawnAt = document.querySelector<HTMLElement>(
            ".test-door-drawn-at",
        )!.dataset.drawnAt!;
        Vitest.expect(JSON.parse(doorDrawnAt)).toEqual({
            startsAt: { x: 20, top: 10, bottom: 28 },
            endsAt: { x: 20, top: 10, bottom: 28 },
        });
    });

    Vitest.it(
        "is nowhere for an editor the mediator does not hold",
        async () => {
            root = ReactDomClient.createRoot(emptyBody());
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        onEditingTheCell={() => undefined}
                    >
                        <SaysWhereTheDoorIsDrawn />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });

            const doorDrawnAt = document.querySelector<HTMLElement>(
                ".test-door-drawn-at",
            )!.dataset.drawnAt!;
            Vitest.expect(JSON.parse(doorDrawnAt)).toBe(null);
        },
    );
});

Vitest.describe("the handle of the mediator", () => {
    Vitest.it(
        "says where the editor of a cell renders a span of its text",
        async () => {
            root = ReactDomClient.createRoot(emptyBody());
            const markdownEditorMediator =
                React.createRef<MarkdownEditorMediator.ComponentWithCellTextLocation>();
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        ref={markdownEditorMediator}
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="She saw the door."
                            onMarkdownCommitted={committedSpy()}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });
            await doubleClick(document.querySelector(".markdown-rendered"));

            const location =
                markdownEditorMediator.current!.locationOfRenderedText(
                    "c1",
                    12,
                    16,
                );

            Vitest.expect(location).toEqual({
                startsAt: { x: 20, top: 10, bottom: 28 },
                endsAt: { x: 20, top: 10, bottom: 28 },
            });
        },
    );

    Vitest.it(
        "says null for a cell whose editor it does not hold",
        async () => {
            root = ReactDomClient.createRoot(emptyBody());
            const markdownEditorMediator =
                React.createRef<MarkdownEditorMediator.ComponentWithCellTextLocation>();
            await React.act(async () => {
                root.render(
                    <MarkdownEditorMediator.MarkdownEditorMediator
                        ref={markdownEditorMediator}
                        onEditingTheCell={() => undefined}
                    >
                        <MarkdownEditor.MarkdownEditor
                            cellId="c1"
                            markdown="She saw the door."
                            onMarkdownCommitted={committedSpy()}
                        />
                    </MarkdownEditorMediator.MarkdownEditorMediator>,
                );
            });

            const location =
                markdownEditorMediator.current!.locationOfRenderedText(
                    "c9",
                    12,
                    16,
                );

            Vitest.expect(location).toBe(null);
        },
    );
});
