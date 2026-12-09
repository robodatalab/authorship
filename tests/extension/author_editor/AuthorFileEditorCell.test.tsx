import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorCell from "../../../extension/webview/author_editor/AuthorFileEditorCell";
import type * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";
import type * as AuthorFileEditorCommandCards from "../../../extension/webview/author_editor/author_file_editor_command_cards";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const RUN_COMMAND: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard =
    {
        commandName: "writeBlurb",
        buttonGroup: "run",
        iconClassName: "",
        tooltip: "",
        runsCellsOfKind: "blurb",
    };

async function mount(cell: React.ReactNode): Promise<void> {
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    await React.act(async () => {
        ReactDomClient.createRoot(container).render(cell);
    });
}

function sidebar(): Element {
    return document.querySelector(".author-file-editor-cell-sidebar")!;
}

async function hover(element: Element, event: string): Promise<void> {
    await React.act(async () => {
        element.dispatchEvent(new MouseEvent(event, { bubbles: true }));
    });
}

Vitest.describe("the sidebar every cell has", () => {
    Vitest.it("is there even when the cell puts nothing in it", async () => {
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCell>
                <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                    Markdown
                </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            </AuthorFileEditorCell.AuthorFileEditorCell>,
        );
        Vitest.expect(sidebar()).not.toBeNull();
        Vitest.expect(sidebar().children).toHaveLength(0);
    });

    Vitest.it("holds what the cell renders into it", async () => {
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={[]}
                runCommand={RUN_COMMAND}
                cellId="c1"
                cellIsFolded={false}
                timesTheHostWroteIt={0}
                sendMessagesToVscode={() => undefined}
            >
                <AuthorFileEditorCell.AuthorFileEditorCell
                    sidebar={<AuthorFileEditorCell.AuthorFileEditorCellRun />}
                >
                    <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                        Contents
                    </AuthorFileEditorCell.AuthorFileEditorCellHeader>
                </AuthorFileEditorCell.AuthorFileEditorCell>
            </AuthorFileEditorCell.AuthorFileEditorCellState>,
        );
        Vitest.expect(
            sidebar().querySelector(".author-file-editor-cell-run"),
        ).not.toBeNull();
    });

    Vitest.it("leaves the cell's own parts out of it", async () => {
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCell>
                <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                    Markdown
                </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            </AuthorFileEditorCell.AuthorFileEditorCell>,
        );
        Vitest.expect(
            sidebar().querySelector(".author-file-editor-cell-header"),
        ).toBeNull();
        Vitest.expect(
            document.querySelector(
                ".author-file-editor-cell-main .author-file-editor-cell-header",
            ),
        ).not.toBeNull();
    });
});

Vitest.describe("the title in the header of a section a cell opens", () => {
    function header(): Element {
        return document.querySelector(".author-file-editor-cell-header")!;
    }

    Vitest.it(
        "names the section, so a folded one can be told from another",
        async () => {
            await mount(
                <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                    Chapter
                    <AuthorFileEditorCell.AuthorFileEditorCellHeaderTitle title="The Door" />
                </AuthorFileEditorCell.AuthorFileEditorCellHeader>,
            );
            Vitest.expect(header().textContent).toBe("ChapterThe Door");
        },
    );

    Vitest.it(
        "says nothing where the section has no title of its own",
        async () => {
            await mount(
                <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                    Chapter
                    <AuthorFileEditorCell.AuthorFileEditorCellHeaderTitle title="" />
                </AuthorFileEditorCell.AuthorFileEditorCellHeader>,
            );
            Vitest.expect(
                header().querySelector(".author-file-editor-cell-header-title"),
            ).toBeNull();
        },
    );
});

Vitest.describe("what the prose checker found", () => {
    const posted: unknown[] = [];

    function errorSaying(
        reasonForError: string,
        correctVersion = "",
    ): CheckProse.ProseCheckError {
        return {
            cellId: "c1",
            startCharacterOffsetInCell: 10,
            endCharacterOffsetInCell: 19,
            wordsInTheCell: "very very",
            isVisible: true,
            ruleThatFoundTheError: "echo",
            isAnErrorOf: "style",
            reasonForError,
            correctVersion,
        };
    }

    async function mountWarning(
        proseErrors: CheckProse.ProseCheckError[],
    ): Promise<void> {
        posted.length = 0;
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={[]}
                cellId="c1"
                cellIsFolded={false}
                timesTheHostWroteIt={0}
                proseErrors={proseErrors}
                sendMessagesToVscode={(message) => posted.push(message)}
            >
                <AuthorFileEditorCell.AuthorFileEditorCellWarning />
            </AuthorFileEditorCell.AuthorFileEditorCellState>,
        );
    }

    function warning(): Element {
        return document.querySelector(".author-file-editor-cell-warning")!;
    }

    Vitest.it("says nothing when it found nothing", async () => {
        await mountWarning([]);
        Vitest.expect(
            document.querySelector(".author-file-editor-cell-warning"),
        ).toBeNull();
    });

    Vitest.it("marks the cell when it found something", async () => {
        await mountWarning([errorSaying("Repeated word")]);
        Vitest.expect(warning().querySelector("i")?.className).toBe(
            "codicon codicon-warning",
        );
    });

    Vitest.it(
        "says no more than that, since a mark is what carries the words",
        async () => {
            await mountWarning([errorSaying("Repeated word", "very")]);

            await hover(warning(), "mouseover");

            Vitest.expect(
                document.querySelector("[role='tooltip']"),
            ).toBeNull();
        },
    );
});

Vitest.describe("the words of the section a cell opens", () => {
    async function mountWords(wordsInTheSection?: number): Promise<void> {
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={[]}
                cellId="c1"
                cellIsFolded={false}
                timesTheHostWroteIt={0}
                wordsInTheSection={wordsInTheSection}
                sendMessagesToVscode={() => undefined}
            >
                <AuthorFileEditorCell.AuthorFileEditorCellWords />
            </AuthorFileEditorCell.AuthorFileEditorCellState>,
        );
    }

    Vitest.it("says how many the section holds", async () => {
        await mountWords(1234);
        Vitest.expect(
            document.querySelector(".author-file-editor-cell-words")
                ?.textContent,
        ).toBe("1,234 words");
    });

    Vitest.it("says nothing on a cell that opens no section", async () => {
        await mountWords(undefined);
        Vitest.expect(
            document.querySelector(".author-file-editor-cell-words"),
        ).toBeNull();
    });
});

Vitest.describe("running a cell that writes itself", () => {
    function ring(): Element {
        return document.querySelector(".author-file-editor-cell-run-progress")!;
    }

    function written(): Element {
        return document.querySelector(
            ".author-file-editor-cell-run-progress-written",
        )!;
    }

    const posted: unknown[] = [];

    async function mountRun(options: {
        runCommand?: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard;
        howFarTheCellHasBeenWritten?: number;
    }): Promise<void> {
        posted.length = 0;
        await mount(
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={[]}
                runCommand={options.runCommand}
                cellId="c1"
                cellIsFolded={false}
                timesTheHostWroteIt={0}
                howFarTheCellHasBeenWritten={
                    options.howFarTheCellHasBeenWritten
                }
                sendMessagesToVscode={(message) => posted.push(message)}
            >
                <AuthorFileEditorCell.AuthorFileEditorCellRun />
            </AuthorFileEditorCell.AuthorFileEditorCellState>,
        );
    }

    Vitest.it("asks for the command that runs cells of this kind", async () => {
        await mountRun({ runCommand: RUN_COMMAND });
        const button = document.querySelector(".author-file-editor-cell-run")!;
        Vitest.expect(button.querySelector("i")?.className).toBe(
            "codicon codicon-play",
        );

        await React.act(async () => {
            button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "writeBlurb",
                commandArguments: { cellId: "c1" },
            },
        ]);
    });

    Vitest.it(
        "offers nothing when no command runs cells of this kind",
        async () => {
            await mountRun({});

            Vitest.expect(
                document.querySelector(".author-file-editor-cell-run"),
            ).toBeNull();
            Vitest.expect(ring()).toBeNull();
        },
    );

    Vitest.it(
        "becomes a ring while it runs, and offers nothing to press",
        async () => {
            await mountRun({
                runCommand: RUN_COMMAND,
                howFarTheCellHasBeenWritten: 0,
            });

            Vitest.expect(
                document.querySelector(".author-file-editor-cell-run"),
            ).toBeNull();
            Vitest.expect(ring().getAttribute("aria-valuenow")).toBe("0");
        },
    );

    Vitest.it("fills the ring as far as the writing has got", async () => {
        await mountRun({
            runCommand: RUN_COMMAND,
            howFarTheCellHasBeenWritten: 0.25,
        });

        const circumference = 2 * Math.PI * 7;
        Vitest.expect(written().getAttribute("stroke-dasharray")).toBe(
            String(circumference),
        );
        Vitest.expect(written().getAttribute("stroke-dashoffset")).toBe(
            String(circumference * 0.75),
        );
        Vitest.expect(ring().getAttribute("aria-valuenow")).toBe("25");
    });

    Vitest.it("closes the ring when the writing is done", async () => {
        await mountRun({
            runCommand: RUN_COMMAND,
            howFarTheCellHasBeenWritten: 1,
        });

        Vitest.expect(written().getAttribute("stroke-dashoffset")).toBe("0");
    });
});
