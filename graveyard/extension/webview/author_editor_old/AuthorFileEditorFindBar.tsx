// Finding and replacing, on the page.
//
// The editor is a webview and the find widget is the text editor's; nothing
// about Ctrl+F reaches in here. So the widget is ours: this is the box, the keys
// that open it, and the state that says which match the author is standing on.
// Where the matches themselves are is find_in_the_document, which is free of the
// DOM and tested without one.

import * as React from "react";
import * as ReactBootstrap from "react-bootstrap";
import * as FindInTheDocument from "../../vscode_runtime/runtime_commands/find_in_the_document";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as ComponentZoomController from "../view_controllers/component_zoom_controller";
import "./AuthorFileEditorFindBar.css";

const NOTHING_LOOKED_FOR: FindInTheDocument.AuthorFileEditorFindQuery = {
    text: "",
    matchCase: false,
    wholeWord: false,
    regex: false,
};

export interface WhatTheAuthorFileEditorIsFinding {
    query: FindInTheDocument.AuthorFileEditorFindQuery;
    askFor: (query: FindInTheDocument.AuthorFileEditorFindQuery) => void;
    isSearching: boolean;
    found: FindInTheDocument.AuthorFileEditorFindMatch[];
    current: FindInTheDocument.AuthorFileEditorFindMatch | null;
    open: (withReplace: boolean) => void;
    close: () => void;
    step: (by: number) => void;
    replaceCurrent: (replacement: string) => void;
    replaceEverywhere: (replacement: string) => void;
    isReplaceShown: boolean;
    showReplace: (shown: boolean) => void;
    lookedForBox: React.RefObject<HTMLInputElement | null>;
}

/**
 * What is being looked for, and where it is.
 *
 * The query outlives the widget being shut, as it does in the editor next door —
 * an author who closes the box and opens it again is looking for the same thing.
 */
export function useAuthorFileEditorFind(
    findMatches: FindInTheDocument.AuthorFileEditorFindMatch[],
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode,
): WhatTheAuthorFileEditorIsFinding {
    const [query, setQuery] = React.useState(NOTHING_LOOKED_FOR);
    const [isSearching, search] = React.useState(false);
    const [isReplaceShown, showReplace] = React.useState(false);
    const [findMatchStoodOn, standOnFindMatch] = React.useState(0);
    const lookedForBox = React.useRef<HTMLInputElement>(null);

    const found = React.useMemo(
        () => (isSearching ? findMatches.filter(isShown) : []),
        [findMatches, isSearching],
    );
    const findMatchesFromTheOneStoodOn = findMatches.slice(findMatchStoodOn);
    const current = isSearching
        ? (findMatchesFromTheOneStoodOn.find(isShown) ?? found[0] ?? null)
        : null;
    const currentFindMatchIndex = current ? findMatches.indexOf(current) : -1;

    function askFor(
        lookedFor: FindInTheDocument.AuthorFileEditorFindQuery,
    ): void {
        setQuery(lookedFor);
        standOnFindMatch(0);
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            "findInTheDocument",
            {
                query: lookedFor,
            },
        );
    }

    function open(withReplace: boolean): void {
        const seed = selectedText();
        if (seed) {
            askFor({ ...query, text: seed });
        } else if (!isSearching) {
            askFor(query);
        }
        search(true);
        if (withReplace) {
            showReplace(true);
        }
        // Opening a box that is already open puts the author back in it, the way
        // pressing the key again does in the editor next door. On the first
        // opening there is no box yet, and the widget takes the focus as it is
        // drawn.
        lookedForBox.current?.focus();
        lookedForBox.current?.select();
    }

    function close(): void {
        search(false);
        standOnFindMatch(0);
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            "findInTheDocument",
            {
                query: NOTHING_LOOKED_FOR,
            },
        );
    }

    function step(by: number): void {
        if (found.length === 0) {
            return;
        }
        const at = current ? found.indexOf(current) : 0;
        const steppedOnto = found[(at + by + found.length) % found.length];
        standOnFindMatch(findMatches.indexOf(steppedOnto));
    }

    function replace(
        findMatchesReplaced: FindInTheDocument.AuthorFileEditorFindMatch[],
        replacement: string,
    ): void {
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            "replaceFindMatches",
            {
                query,
                replacement,
                findMatches: findMatchesReplaced,
            },
        );
    }

    function replaceCurrent(replacement: string): void {
        if (!current) {
            return;
        }
        replace([current], replacement);
        // Past what was just written, not at it: replacing "the" with "there"
        // would otherwise land on the match it had just made and never move on.
        standOnFindMatch(currentFindMatchIndex + 1);
    }

    React.useEffect(() => {
        const pressed = (event: KeyboardEvent): void => {
            if (isReplaceKey(event)) {
                event.preventDefault();
                open(true);
            } else if (isFindKey(event)) {
                event.preventDefault();
                open(false);
            } else if (isSearching && event.key === "Escape") {
                event.preventDefault();
                close();
            } else if (isSearching && event.key === "F3") {
                event.preventDefault();
                step(event.shiftKey ? -1 : 1);
            }
        };
        document.addEventListener("keydown", pressed);
        return () => document.removeEventListener("keydown", pressed);
    });

    const cellStoodOn = current?.cellId;

    // Bringing the current match on screen without taking the focus off the box:
    // the author is still typing what they are looking for, and a match that took
    // the caret with it would put the next keystroke in the manuscript.
    React.useEffect(() => {
        if (current === null) {
            return;
        }
        ComponentZoomController.ComponentZoomController.zoomOnText(
            current.cellId,
            current.startCharacterOffsetInCell,
            current.endCharacterOffsetInCell,
        );
    }, [cellStoodOn, currentFindMatchIndex]);

    return {
        query,
        askFor,
        isSearching,
        found,
        current,
        isReplaceShown,
        showReplace,
        lookedForBox,
        open,
        close,
        step,
        replaceCurrent,
        replaceEverywhere: (replacement: string) => replace(found, replacement),
    };
}

function isShown(
    findMatch: FindInTheDocument.AuthorFileEditorFindMatch,
): boolean {
    return findMatch.isVisible;
}

/** Ctrl+F, and Cmd+F on a Mac. */
function isFindKey(event: KeyboardEvent): boolean {
    return (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "f"
    );
}

/** Ctrl+H, and Cmd+Alt+F on a Mac, where Cmd+H is the system's own. */
function isReplaceKey(event: KeyboardEvent): boolean {
    if (event.altKey) {
        // Alt makes the key itself say something else on a Mac; what is meant is
        // where the key is on the keyboard.
        return (event.ctrlKey || event.metaKey) && event.code === "KeyF";
    }
    return (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "h";
}

/**
 * What the author has selected, when it is a line of it worth searching for.
 *
 * The box seeds itself from the selection the way the editor's does. Its own
 * selection is not a seed — opening find twice would then search for whatever it
 * had already highlighted in the box.
 */
function selectedText(): string {
    const focused = document.activeElement;
    if (focused instanceof HTMLInputElement) {
        return "";
    }
    const text = window.getSelection()?.toString() ?? "";
    return text.includes("\n") ? "" : text;
}

interface AuthorFileEditorFindBarProps {
    find: WhatTheAuthorFileEditorIsFinding;
}

export function AuthorFileEditorFindBar({
    find,
}: AuthorFileEditorFindBarProps) {
    const [replacement, replaceWith] = React.useState("");
    const written = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (find.isSearching) {
            find.lookedForBox.current?.focus();
            find.lookedForBox.current?.select();
        }
    }, [find.isSearching]);

    React.useEffect(() => {
        if (find.isReplaceShown) {
            written.current?.focus();
        }
    }, [find.isReplaceShown]);

    if (!find.isSearching) {
        return null;
    }

    const nothingToStepThrough = find.found.length === 0;
    const at = find.current ? find.found.indexOf(find.current) : -1;
    const matchTheAuthorStandsOn = nothingToStepThrough
        ? "No results"
        : `${at + 1} of ${find.found.length}`;
    const isQueryUnderstood = FindInTheDocument.isUnderstood(find.query);

    return (
        <ReactBootstrap.Card
            className="position-absolute top-100 end-0 me-2 z-3 shadow-sm"
            style={{ width: "28rem" }}
        >
            <ReactBootstrap.Stack
                direction="horizontal"
                gap={1}
                className="p-1 align-items-stretch"
            >
                <ReactBootstrap.Button
                    size="sm"
                    variant="outline-secondary"
                    title="Toggle Replace"
                    aria-label="Toggle Replace"
                    aria-expanded={find.isReplaceShown}
                    onClick={() => find.showReplace(!find.isReplaceShown)}
                >
                    <i
                        className={
                            find.isReplaceShown
                                ? "codicon codicon-chevron-down"
                                : "codicon codicon-chevron-right"
                        }
                    />
                </ReactBootstrap.Button>
                <ReactBootstrap.Stack gap={1}>
                    <ReactBootstrap.InputGroup size="sm">
                        <ReactBootstrap.Form.Control
                            ref={find.lookedForBox}
                            type="text"
                            placeholder="Find"
                            aria-label="Find"
                            isInvalid={!isQueryUnderstood}
                            value={find.query.text}
                            onChange={(event) =>
                                find.askFor({
                                    ...find.query,
                                    text: event.currentTarget.value,
                                })
                            }
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    find.step(event.shiftKey ? -1 : 1);
                                }
                            }}
                        />
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Match Case"
                            aria-label="Match Case"
                            aria-pressed={find.query.matchCase}
                            active={find.query.matchCase}
                            onClick={() =>
                                find.askFor({
                                    ...find.query,
                                    matchCase: !find.query.matchCase,
                                })
                            }
                        >
                            <i className="codicon codicon-case-sensitive" />
                        </ReactBootstrap.Button>
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Match Whole Word"
                            aria-label="Match Whole Word"
                            aria-pressed={find.query.wholeWord}
                            active={find.query.wholeWord}
                            onClick={() =>
                                find.askFor({
                                    ...find.query,
                                    wholeWord: !find.query.wholeWord,
                                })
                            }
                        >
                            <i className="codicon codicon-whole-word" />
                        </ReactBootstrap.Button>
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Use Regular Expression"
                            aria-label="Use Regular Expression"
                            aria-pressed={find.query.regex}
                            active={find.query.regex}
                            onClick={() =>
                                find.askFor({
                                    ...find.query,
                                    regex: !find.query.regex,
                                })
                            }
                        >
                            <i className="codicon codicon-regex" />
                        </ReactBootstrap.Button>
                        {find.query.text !== "" && (
                            <ReactBootstrap.InputGroup.Text>
                                {matchTheAuthorStandsOn}
                            </ReactBootstrap.InputGroup.Text>
                        )}
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Previous Match"
                            aria-label="Previous Match"
                            disabled={nothingToStepThrough}
                            onClick={() => find.step(-1)}
                        >
                            <i className="codicon codicon-arrow-up" />
                        </ReactBootstrap.Button>
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Next Match"
                            aria-label="Next Match"
                            disabled={nothingToStepThrough}
                            onClick={() => find.step(1)}
                        >
                            <i className="codicon codicon-arrow-down" />
                        </ReactBootstrap.Button>
                        <ReactBootstrap.Button
                            variant="outline-secondary"
                            title="Close"
                            aria-label="Close"
                            onClick={find.close}
                        >
                            <i className="codicon codicon-close" />
                        </ReactBootstrap.Button>
                    </ReactBootstrap.InputGroup>
                    {find.isReplaceShown && (
                        <ReactBootstrap.InputGroup size="sm">
                            <ReactBootstrap.Form.Control
                                ref={written}
                                type="text"
                                placeholder="Replace"
                                aria-label="Replace"
                                value={replacement}
                                onChange={(event) =>
                                    replaceWith(event.currentTarget.value)
                                }
                                onKeyDown={(event) => {
                                    if (event.key !== "Enter") {
                                        return;
                                    }
                                    event.preventDefault();
                                    if (
                                        event.ctrlKey ||
                                        event.metaKey ||
                                        event.altKey
                                    ) {
                                        find.replaceEverywhere(replacement);
                                    } else {
                                        find.replaceCurrent(replacement);
                                    }
                                }}
                            />
                            <ReactBootstrap.Button
                                variant="outline-secondary"
                                title="Replace"
                                aria-label="Replace"
                                disabled={nothingToStepThrough}
                                onClick={() => find.replaceCurrent(replacement)}
                            >
                                <i className="codicon codicon-replace" />
                            </ReactBootstrap.Button>
                            <ReactBootstrap.Button
                                variant="outline-secondary"
                                title="Replace All"
                                aria-label="Replace All"
                                disabled={nothingToStepThrough}
                                onClick={() =>
                                    find.replaceEverywhere(replacement)
                                }
                            >
                                <i className="codicon codicon-replace-all" />
                            </ReactBootstrap.Button>
                        </ReactBootstrap.InputGroup>
                    )}
                </ReactBootstrap.Stack>
            </ReactBootstrap.Stack>
        </ReactBootstrap.Card>
    );
}
