import * as React from "react";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as AuthorFileEditorCommandCards from "./author_file_editor_command_cards";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import type * as AuthorFileEditorFind from "./AuthorFileEditorFind";
import type * as FindInTheDocument from "../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as MarkdownEditorStoryTextHighlight from "../markdown/MarkdownEditorStoryTextHighlight";
import "./AuthorFileEditorCell.css";

interface AuthorFileEditorCellProps {
    sidebar?: React.ReactNode;
    actions?: React.ReactNode;
    children?: React.ReactNode;
}

interface AuthorFileEditorCellActionsProps {
    children?: React.ReactNode;
}

const RUN_RING_RADIUS = 7;
const RUN_RING_CIRCUMFERENCE = 2 * Math.PI * RUN_RING_RADIUS;

interface AuthorFileEditorCellHeaderProps {
    children?: React.ReactNode;
}

interface AuthorFileEditorCellHeaderTitleProps {
    title?: string;
}

interface AuthorFileEditorCellBodyProps {
    children?: React.ReactNode;
}

interface AuthorFileEditorCellFooterProps {
    children?: React.ReactNode;
}

interface AuthorFileEditorCellCardProps {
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
        <div className="author-file-editor-cell-actions">
            <span
                className="author-file-editor-cell-actions-button author-file-editor-cell-drag-handle"
                draggable
                title="Drag to move"
                aria-label="Drag to move"
                onDragStart={onDragStarted}
                onDragEnd={onDragEnded}
            >
                <i className="codicon codicon-gripper" />
            </span>
            {cellCommands
                .filter((command) => isDrawnOnCell(command, cellIsFolded))
                .map((command) => (
                    <button
                        key={command.commandName}
                        type="button"
                        className="author-file-editor-cell-actions-button"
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
                    </button>
                ))}
            {children}
        </div>
    );
}

export function AuthorFileEditorCell({
    sidebar,
    actions,
    children,
}: AuthorFileEditorCellProps) {
    return (
        <section className="author-file-editor-cell">
            <AuthorFileEditorCellActions>{actions}</AuthorFileEditorCellActions>
            <div className="author-file-editor-cell-sidebar">{sidebar}</div>
            <div className="author-file-editor-cell-main">{children}</div>
        </section>
    );
}

export function AuthorFileEditorCellHeader({
    children,
}: AuthorFileEditorCellHeaderProps) {
    return (
        <section className="author-file-editor-cell-header">{children}</section>
    );
}

export function AuthorFileEditorCellHeaderTitle({
    title,
}: AuthorFileEditorCellHeaderTitleProps) {
    if (!title) {
        return null;
    }

    return (
        <span className="author-file-editor-cell-header-title">{title}</span>
    );
}

export function AuthorFileEditorCellBody({
    children,
}: AuthorFileEditorCellBodyProps) {
    return (
        <section className="author-file-editor-cell-body">{children}</section>
    );
}

export function AuthorFileEditorCellFooter({
    children,
}: AuthorFileEditorCellFooterProps) {
    return (
        <section className="author-file-editor-cell-footer">{children}</section>
    );
}

export function AuthorFileEditorCellCard({
    children,
}: AuthorFileEditorCellCardProps) {
    return <div className="author-file-editor-cell-card">{children}</div>;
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
        <span className="author-file-editor-cell-words">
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
        <div
            className="author-file-editor-cell-warning"
            aria-label={`${proseErrors.length} to look at`}
        >
            <i className="codicon codicon-warning" />
        </div>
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
        const howFarAlong = howFarTheCellHasBeenWritten;
        return (
            <div
                className="author-file-editor-cell-run-progress"
                role="progressbar"
                aria-label="Writing this section…"
                aria-valuenow={Math.round(howFarAlong * 100)}
            >
                <svg viewBox="0 0 16 16" width="16" height="16">
                    <circle
                        className="author-file-editor-cell-run-progress-track"
                        cx="8"
                        cy="8"
                        r={RUN_RING_RADIUS}
                    />
                    <circle
                        className="author-file-editor-cell-run-progress-written"
                        cx="8"
                        cy="8"
                        r={RUN_RING_RADIUS}
                        strokeDasharray={RUN_RING_CIRCUMFERENCE}
                        strokeDashoffset={
                            RUN_RING_CIRCUMFERENCE * (1 - howFarAlong)
                        }
                    />
                </svg>
            </div>
        );
    }

    return (
        <button
            type="button"
            className="author-file-editor-cell-run"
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
        </button>
    );
}
