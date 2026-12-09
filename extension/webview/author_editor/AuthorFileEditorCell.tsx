import * as React from "react";
import * as ReactBootstrap from "react-bootstrap";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as AuthorFileEditorCommandCards from "./author_file_editor_command_cards";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import type * as AuthorFileEditorFind from "./AuthorFileEditorFind";
import type * as FindInTheDocument from "../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as MarkdownEditorStoryTextHighlight from "../markdown/MarkdownEditorStoryTextHighlight";

interface AuthorFileEditorCellActionsProps {
    children?: React.ReactNode;
}

interface AuthorFileEditorCellStateProps {
    cellCommands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    runCommand?: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard;
    cellId: string;
    cellIsFolded: boolean;
    timesTheHostWroteIt: number;
    proseErrors?: CheckProse.ProseCheckError[];
    storyTextHighlights?: MarkdownEditorStoryTextHighlight.MarkdownEditorStoryTextHighlight[];
    findMatches?: FindInTheDocument.AuthorFileEditorFindMatch[];
    currentFindMatch?: FindInTheDocument.AuthorFileEditorFindMatch | null;
    howFarTheCellHasBeenWritten?: number;
    wordsInTheSection?: number;
    onStoryTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onStoryTextClicked?: (clickedAt: number) => void;
    onDragStarted?: (event: React.DragEvent<HTMLElement>) => void;
    onDragEnded?: () => void;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    children?: React.ReactNode;
}

const AuthorFileEditorCellStateContext = React.createContext<
    Omit<AuthorFileEditorCellStateProps, "children">
>({
    cellCommands: [],
    runCommand: undefined,
    cellId: "",
    cellIsFolded: false,
    timesTheHostWroteIt: 0,
    proseErrors: [],
    storyTextHighlights: undefined,
    findMatches: [],
    currentFindMatch: null,
    howFarTheCellHasBeenWritten: undefined,
    wordsInTheSection: undefined,
    onStoryTextSelected: () => undefined,
    onStoryTextClicked: () => undefined,
    onDragStarted: () => undefined,
    onDragEnded: () => undefined,
    sendMessagesToVscode: () => undefined,
});

export function AuthorFileEditorCellState({
    cellCommands,
    runCommand,
    cellId,
    cellIsFolded,
    timesTheHostWroteIt,
    proseErrors = [],
    storyTextHighlights,
    findMatches = [],
    currentFindMatch = null,
    howFarTheCellHasBeenWritten,
    wordsInTheSection,
    onStoryTextSelected = () => undefined,
    onStoryTextClicked = () => undefined,
    onDragStarted = () => undefined,
    onDragEnded = () => undefined,
    sendMessagesToVscode,
    children,
}: AuthorFileEditorCellStateProps) {
    return (
        <AuthorFileEditorCellStateContext.Provider
            value={{
                cellCommands,
                runCommand,
                cellId,
                cellIsFolded,
                timesTheHostWroteIt,
                proseErrors,
                storyTextHighlights,
                findMatches,
                currentFindMatch,
                howFarTheCellHasBeenWritten,
                wordsInTheSection,
                onStoryTextSelected,
                onStoryTextClicked,
                onDragStarted,
                onDragEnded,
                sendMessagesToVscode,
            }}
        >
            {children}
        </AuthorFileEditorCellStateContext.Provider>
    );
}

export function isDrawnOnCell(
    command: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard,
    cellIsFolded: boolean,
): boolean {
    return (
        command.drawnWhenTheCellIsFolded === undefined ||
        command.drawnWhenTheCellIsFolded === cellIsFolded
    );
}

export function useAuthorFileEditorCellTimesTheHostWroteIt(): number {
    return React.useContext(AuthorFileEditorCellStateContext).timesTheHostWroteIt;
}

export function AuthorFileEditorCellActions({
    children,
}: AuthorFileEditorCellActionsProps) {
    const {
        cellCommands,
        cellId,
        cellIsFolded,
        onDragStarted,
        onDragEnded,
        sendMessagesToVscode,
    } = React.useContext(AuthorFileEditorCellStateContext);
    return (
        <ReactBootstrap.ButtonGroup
            size="sm"
            className="ms-auto"
            aria-label="Cell actions"
        >
            <ReactBootstrap.Button
                as="span"
                variant="outline-secondary"
                draggable={true}
                title="Drag to move"
                aria-label="Drag to move"
                onDragStart={onDragStarted}
                onDragEnd={onDragEnded}
            >
                <i className="codicon codicon-gripper" />
            </ReactBootstrap.Button>
            {cellCommands
                .filter((command) => isDrawnOnCell(command, cellIsFolded))
                .map((command) => (
                    <ReactBootstrap.Button
                        key={command.commandName}
                        variant="outline-secondary"
                        title={command.tooltip}
                        aria-label={command.tooltip}
                        onClick={() =>
                            SendRuntimeCommands.invokeAuthorDocumentCommand(
                                sendMessagesToVscode,
                                command.commandName,
                                { cellId },
                            )
                        }
                    >
                        <i className={command.iconClassName} />
                    </ReactBootstrap.Button>
                ))}
            {children}
        </ReactBootstrap.ButtonGroup>
    );
}

export function useAuthorFileEditorCellProseErrors(): CheckProse.ProseCheckError[] {
    return React.useContext(AuthorFileEditorCellStateContext).proseErrors ?? [];
}

export function useAuthorFileEditorCellStoryTextHighlights():
    | MarkdownEditorStoryTextHighlight.MarkdownEditorStoryTextHighlight[]
    | undefined {
    return React.useContext(AuthorFileEditorCellStateContext).storyTextHighlights;
}

export function useAuthorFileEditorCellStoryTextSelected(): (
    selectedFrom: number,
    selectedTo: number,
) => void {
    return (
        React.useContext(AuthorFileEditorCellStateContext).onStoryTextSelected ??
        (() => undefined)
    );
}

export function useAuthorFileEditorCellStoryTextClicked(): (
    clickedAt: number,
) => void {
    return (
        React.useContext(AuthorFileEditorCellStateContext).onStoryTextClicked ??
        (() => undefined)
    );
}

function useAuthorFileEditorCellFind(): {
    matches: FindInTheDocument.AuthorFileEditorFindMatch[];
    current: FindInTheDocument.AuthorFileEditorFindMatch | null;
} {
    const { findMatches, currentFindMatch } = React.useContext(
        AuthorFileEditorCellStateContext,
    );
    return { matches: findMatches ?? [], current: currentFindMatch ?? null };
}

/** Where the cell's prose is to be marked, as the markdown editor takes it. */
export function useAuthorFileEditorCellFindHighlights(): AuthorFileEditorFind.AuthorFileEditorFindHighlight[] {
    const { matches, current } = useAuthorFileEditorCellFind();
    return matches.map((match) => ({
        at: match.startCharacterOffsetInCell,
        end: match.endCharacterOffsetInCell,
        isCurrent: match === current,
    }));
}

export function AuthorFileEditorCellWords() {
    const { wordsInTheSection } = React.useContext(AuthorFileEditorCellStateContext);

    if (wordsInTheSection === undefined) {
        return null;
    }

    return (
        <span className="text-secondary">
            {wordsInTheSection.toLocaleString()} words
        </span>
    );
}

export function AuthorFileEditorCellWarning() {
    const proseErrors = useAuthorFileEditorCellProseErrors();

    if (proseErrors.length === 0) {
        return null;
    }

    return (
        <i
            className="codicon codicon-warning text-warning"
            aria-label={`${proseErrors.length} to look at`}
        />
    );
}

export function AuthorFileEditorCellRun() {
    const {
        runCommand,
        cellId,
        howFarTheCellHasBeenWritten,
        sendMessagesToVscode,
    } = React.useContext(AuthorFileEditorCellStateContext);

    if (!runCommand) {
        return null;
    }

    if (howFarTheCellHasBeenWritten !== undefined) {
        return (
            <ReactBootstrap.ProgressBar
                style={{ width: 64 }}
                now={Math.round(howFarTheCellHasBeenWritten * 100)}
                aria-label="Writing this section…"
            />
        );
    }

    return (
        <ReactBootstrap.Button
            size="sm"
            variant="outline-secondary"
            title="Write this section"
            aria-label="Write this section"
            onClick={() =>
                SendRuntimeCommands.invokeAuthorDocumentCommand(
                    sendMessagesToVscode,
                    runCommand.commandName,
                    { cellId },
                )
            }
        >
            <i className="codicon codicon-play" />
        </ReactBootstrap.Button>
    );
}
