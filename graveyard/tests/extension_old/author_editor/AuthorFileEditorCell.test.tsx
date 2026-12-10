import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorCell from "../../../extension/webview/author_editor_old/AuthorFileEditorCell";
import type * as CheckProse from "../../../extension/vscode_runtime/runtime_commands/check_prose";
import type * as AuthorFileEditorCommandCards from "../../../extension/webview/author_editor_old/author_file_editor_command_cards";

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

async function hover(element: Element, event: string): Promise<void> {
    await React.act(async () => {
        element.dispatchEvent(new MouseEvent(event, { bubbles: true }));
    });
}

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
        return document.querySelector("[aria-label='1 to look at']")!;
    }

    Vitest.it("says nothing when it found nothing", async () => {
        await mountWarning([]);
        Vitest.expect(document.querySelector(".codicon-warning")).toBeNull();
    });

    Vitest.it("marks the cell when it found something", async () => {
        await mountWarning([errorSaying("Repeated word")]);
        Vitest.expect(warning().className).toBe(
            "codicon codicon-warning text-warning",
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
        Vitest.expect(document.body.textContent).toBe("1,234 words");
    });

    Vitest.it("says nothing on a cell that opens no section", async () => {
        await mountWords(undefined);
        Vitest.expect(document.body.textContent).toBe("");
    });
});

Vitest.describe("running a cell that writes itself", () => {
    function progressBar(): HTMLElement {
        return document.querySelector<HTMLElement>("[role='progressbar']")!;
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
        const button = document.querySelector(
            "[aria-label='Write this section']",
        )!;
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
                document.querySelector("[aria-label='Write this section']"),
            ).toBeNull();
            Vitest.expect(progressBar()).toBeNull();
        },
    );

    Vitest.it(
        "becomes a progress bar while it runs, and offers nothing to press",
        async () => {
            await mountRun({
                runCommand: RUN_COMMAND,
                howFarTheCellHasBeenWritten: 0,
            });

            Vitest.expect(
                document.querySelector("[aria-label='Write this section']"),
            ).toBeNull();
            Vitest.expect(progressBar().getAttribute("aria-valuenow")).toBe(
                "0",
            );
        },
    );

    Vitest.it("fills the bar as far as the writing has got", async () => {
        await mountRun({
            runCommand: RUN_COMMAND,
            howFarTheCellHasBeenWritten: 0.25,
        });

        Vitest.expect([
            progressBar().getAttribute("aria-valuenow"),
            progressBar().style.width,
        ]).toEqual(["25", "25%"]);
    });

    Vitest.it("fills the bar when the writing is done", async () => {
        await mountRun({
            runCommand: RUN_COMMAND,
            howFarTheCellHasBeenWritten: 1,
        });

        Vitest.expect(progressBar().style.width).toBe("100%");
    });
});
