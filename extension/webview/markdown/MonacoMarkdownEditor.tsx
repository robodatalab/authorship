import * as React from "react";
import * as ReactDom from "react-dom";
import * as monaco from "monaco-editor/editor/editor.api";
import * as MonacoMarkdown from "monaco-editor/languages/definitions/markdown/markdown.js";
import "monaco-editor/editor/contrib/multicursor/browser/multicursor.js";
import * as LinterTooltip from "../linter/LinterTooltip";

import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import * as Highligh from "./MarkdownEditorStoryTextHighlight";
import * as MarkdownEditorMediator from "./MarkdownEditorMediator";

monaco.languages.register({ id: "markdown" });
monaco.languages.setLanguageConfiguration("markdown", MonacoMarkdown.conf);
monaco.languages.setMonarchTokensProvider("markdown", MonacoMarkdown.language);

monaco.editor.addKeybindingRules([
    { keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyZ, command: null },
    {
        keybinding:
            monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyZ,
        command: null,
    },
    { keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyY, command: null },
    { keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF, command: null },
    { keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyH, command: null },
    {
        keybinding:
            monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
        command: null,
    },
    { keybinding: monaco.KeyCode.F3, command: null },
    { keybinding: monaco.KeyMod.Shift | monaco.KeyCode.F3, command: null },
]);

const HOLD_TOOLTIP_MS = 200;
const MONACO_THEME_FROM_VSCODE = "author-file-editor";

interface MonacoMarkdownEditorProps {
    cellId: string;
    markdown: string;
    errors: CheckProse.ProseCheckError[];
    highlights: AuthorFileEditorFind.AuthorFileEditorFindHighlight[];
    storyTextHighlights: Highligh.MarkdownEditorStoryTextHighlight[];
    onFixAsked: (error: CheckProse.ProseCheckError) => void;
    onTextSelected: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked: (clickedAt: number) => void;
    onMarkdownChanged: (markdown: string) => void;
    onFinished: () => void;
}

interface MarkdownEditorErrorUnderPointer {
    error: CheckProse.ProseCheckError;
    top: number;
    left: number;
}

export function MonacoMarkdownEditor({
    cellId,
    markdown,
    errors,
    highlights,
    storyTextHighlights,
    onFixAsked,
    onTextSelected,
    onTextClicked,
    onMarkdownChanged,
    onFinished,
}: MonacoMarkdownEditorProps) {
    const editorsDrawn = MarkdownEditorMediator.useMarkdownEditorsDrawn();
    const editorHost = React.useRef<HTMLDivElement>(null);
    const monacoEditor =
        React.useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const drawnMarks =
        React.useRef<monaco.editor.IEditorDecorationsCollection | null>(null);
    const drawnHighlights =
        React.useRef<monaco.editor.IEditorDecorationsCollection | null>(null);
    const drawnStoryTextHighlights =
        React.useRef<monaco.editor.IEditorDecorationsCollection | null>(null);
    const errorsNow = React.useRef(errors);
    errorsNow.current = errors;
    const [errorUnderPointer, sayErrorUnderPointer] =
        React.useState<MarkdownEditorErrorUnderPointer | null>(null);
    const hidingTheTooltip = React.useRef<
        ReturnType<typeof setTimeout> | undefined
    >(undefined);
    const pointerIsOnTheTooltip = React.useRef(false);
    const latestCallbacks = React.useRef({
        onMarkdownChanged,
        onFinished,
        onTextSelected,
        onTextClicked,
    });
    latestCallbacks.current = {
        onMarkdownChanged,
        onFinished,
        onTextSelected,
        onTextClicked,
    };

    React.useEffect(() => {
        const node = editorHost.current;
        if (!node) {
            return;
        }
        const styleOfThePage = getComputedStyle(document.body);
        const editorForeground = styleOfThePage
            .getPropertyValue("--vscode-editor-foreground")
            .trim()
            .replace("#", "");
        monaco.editor.defineTheme(MONACO_THEME_FROM_VSCODE, {
            base: document.body.classList.contains("vscode-light")
                ? "vs"
                : "vs-dark",
            inherit: true,
            rules: editorForeground
                ? [{ token: "", foreground: editorForeground }]
                : [],
            colors: { "editor.background": "#00000000" },
        });
        const editor = monaco.editor.create(node, {
            value: markdown,
            language: "markdown",
            theme: MONACO_THEME_FROM_VSCODE,
            editContext: false,
            automaticLayout: true,
            fontFamily:
                styleOfThePage
                    .getPropertyValue("--vscode-editor-font-family")
                    .trim() || undefined,
            fontSize:
                parseFloat(
                    styleOfThePage.getPropertyValue(
                        "--vscode-editor-font-size",
                    ),
                ) || undefined,
            fontWeight:
                styleOfThePage
                    .getPropertyValue("--vscode-editor-font-weight")
                    .trim() || undefined,
            lineHeight:
                parseFloat(
                    styleOfThePage.getPropertyValue(
                        "--markdown-editor-line-height-to-font-size",
                    ),
                ) || undefined,
            wordWrap: "on",
            wordWrapBreakAfterCharacters: " \t-–—",
            wordWrapBreakBeforeCharacters: "",
            lineNumbers: "off",
            glyphMargin: false,
            folding: false,
            lineDecorationsWidth: 0,
            lineNumbersMinChars: 0,
            minimap: { enabled: false },
            overviewRulerLanes: 0,
            renderLineHighlight: "none",
            scrollBeyondLastLine: false,
            scrollbar: {
                vertical: "hidden",
                horizontal: "hidden",
                verticalScrollbarSize: 0,
                alwaysConsumeMouseWheel: false,
                useShadows: false,
            },
            wordBasedSuggestions: "off",
            quickSuggestions: false,
            suggestOnTriggerCharacters: false,
            links: false,
            occurrencesHighlight: "off",
            codeLens: false,
            contextmenu: false,
        });

        const fitToContent = (): void => {
            node.style.height = `${editor.getContentHeight()}px`;
            editor.layout();
        };

        drawnMarks.current = editor.createDecorationsCollection([]);
        drawnHighlights.current = editor.createDecorationsCollection([]);
        drawnStoryTextHighlights.current = editor.createDecorationsCollection(
            [],
        );

        const errorUnderPointer = (
            event: monaco.editor.IEditorMouseEvent,
        ): MarkdownEditorErrorUnderPointer | null => {
            const model = editor.getModel();
            const position = event.target.position;
            if (!model || !position) {
                return null;
            }
            const offset = model.getOffsetAt(position);
            const error = errorsNow.current.find(
                (marked) =>
                    offset >= marked.startCharacterOffsetInCell &&
                    offset <= marked.endCharacterOffsetInCell,
            );
            const wordsDrawnAt =
                error && editor.getScrolledVisiblePosition(position);
            if (!error || !wordsDrawnAt) {
                return null;
            }
            const editorBox = node.getBoundingClientRect();
            return {
                error,
                top: editorBox.top + wordsDrawnAt.top + wordsDrawnAt.height,
                left: editorBox.left + wordsDrawnAt.left,
            };
        };

        const contentResized = editor.onDidContentSizeChange(fitToContent);
        const hideTheTooltipUnlessItIsPointedAt = (): void => {
            clearTimeout(hidingTheTooltip.current);
            hidingTheTooltip.current = setTimeout(() => {
                if (!pointerIsOnTheTooltip.current) {
                    sayErrorUnderPointer(null);
                }
            }, HOLD_TOOLTIP_MS);
        };
        const pointerMoved = editor.onMouseMove((event) => {
            const underPointer = errorUnderPointer(event);
            if (underPointer) {
                clearTimeout(hidingTheTooltip.current);
                sayErrorUnderPointer(underPointer);
            } else {
                hideTheTooltipUnlessItIsPointedAt();
            }
        });
        const pointerLeft = editor.onMouseLeave(
            hideTheTooltipUnlessItIsPointedAt,
        );
        const contentChanged = editor.onDidChangeModelContent((changed) => {
            if (changed.isFlush) {
                return;
            }
            latestCallbacks.current.onMarkdownChanged(editor.getValue());
        });
        const selectionChanged = editor.onDidChangeCursorSelection(
            (changed) => {
                const model = editor.getModel();
                if (!model) {
                    return;
                }
                latestCallbacks.current.onTextSelected(
                    model.getOffsetAt(changed.selection.getStartPosition()),
                    model.getOffsetAt(changed.selection.getEndPosition()),
                );
            },
        );
        const pointerReleased = editor.onMouseUp((event) => {
            const model = editor.getModel();
            const position = event.target.position;
            if (!model || !position) {
                return;
            }
            latestCallbacks.current.onTextClicked(model.getOffsetAt(position));
        });
        const textLocationRef = editorsDrawn.createTextLocationRef(cellId);
        textLocationRef({
            locationOfRenderedText: (from, to) => {
                const model = editor.getModel();
                if (!model) {
                    return null;
                }
                const startPosition = model.getPositionAt(from);
                const endPosition = model.getPositionAt(to);
                const startsAt =
                    editor.getScrolledVisiblePosition(startPosition);
                const endsAt = editor.getScrolledVisiblePosition(endPosition);
                if (!startsAt || !endsAt) {
                    return null;
                }
                const editorDrawnAt = node.getBoundingClientRect();
                return {
                    startsAt: {
                        x: editorDrawnAt.left + startsAt.left,
                        top: editorDrawnAt.top + startsAt.top,
                        bottom:
                            editorDrawnAt.top + startsAt.top + startsAt.height,
                    },
                    endsAt: {
                        x: editorDrawnAt.left + endsAt.left,
                        top: editorDrawnAt.top + endsAt.top,
                        bottom: editorDrawnAt.top + endsAt.top + endsAt.height,
                    },
                };
            },
        });
        const escapePressed = (event: KeyboardEvent): void => {
            if (event.key === "Escape") {
                latestCallbacks.current.onFinished();
            }
        };
        window.addEventListener("keydown", escapePressed, true);
        monacoEditor.current = editor;

        fitToContent();
        editor.focus();

        return () => {
            monacoEditor.current = null;
            textLocationRef(null);
            window.removeEventListener("keydown", escapePressed, true);
            clearTimeout(hidingTheTooltip.current);
            contentResized.dispose();
            pointerMoved.dispose();
            pointerLeft.dispose();
            contentChanged.dispose();
            selectionChanged.dispose();
            pointerReleased.dispose();
            editor.dispose();
        };
    }, []);

    React.useEffect(() => {
        const editor = monacoEditor.current;
        const model = editor?.getModel();
        if (!editor || !model || editor.getValue() === markdown) {
            return;
        }
        const shown = editor.getValue();
        const position = editor.getPosition();
        const stoodAt = position ? model.getOffsetAt(position) : 0;
        editor.setValue(markdown);
        editor.setPosition(
            model.getPositionAt(
                whereTheCursorStandsInTheNewText(shown, markdown, stoodAt),
            ),
        );
    }, [markdown]);

    React.useEffect(() => {
        const editor = monacoEditor.current;
        if (editor && editor.getValue() !== markdown) {
            editor.setValue(markdown);
        }
    }, [markdown]);

    React.useEffect(() => {
        const model = monacoEditor.current?.getModel();
        if (!model) {
            return;
        }
        drawnMarks.current?.set(
            errors.map((error) => ({
                range: monaco.Range.fromPositions(
                    model.getPositionAt(error.startCharacterOffsetInCell),
                    model.getPositionAt(error.endCharacterOffsetInCell),
                ),
                options: {
                    inlineClassName: `markdown-editor-mark markdown-editor-mark-${error.isAnErrorOf}`,
                },
            })),
        );
    }, [errors, markdown]);

    // A cell open for typing shows no HTML, so its matches are marked by the
    // text editor instead — in the same colours the rest of the page marks them,
    // so that stepping from one to the next does not change what a match looks
    // like halfway through the document.
    React.useEffect(() => {
        const model = monacoEditor.current?.getModel();
        if (!model) {
            return;
        }
        drawnHighlights.current?.set(
            highlights.map((highlight) => ({
                range: monaco.Range.fromPositions(
                    model.getPositionAt(highlight.at),
                    model.getPositionAt(highlight.end),
                ),
                options: {
                    inlineClassName: highlight.isCurrent
                        ? "author-file-editor-find-match author-file-editor-find-match-current"
                        : "author-file-editor-find-match",
                },
            })),
        );
    }, [highlights, markdown]);

    React.useEffect(() => {
        const model = monacoEditor.current?.getModel();
        if (!model) {
            return;
        }
        drawnStoryTextHighlights.current?.set(
            storyTextHighlights.map((highlighted) => ({
                range: monaco.Range.fromPositions(
                    model.getPositionAt(highlighted.startCharacterOffsetInCell),
                    model.getPositionAt(highlighted.endCharacterOffsetInCell),
                ),
                options: {
                    inlineClassName: highlighted.emphasized
                        ? `markdown-editor-story-text-highlight markdown-editor-story-text-highlight-emphasized markdown-editor-story-text-highlight-${highlighted.highlightColor % Highligh.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES}`
                        : `markdown-editor-story-text-highlight markdown-editor-story-text-highlight-${highlighted.highlightColor % Highligh.STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES}`,
                },
            })),
        );
    }, [storyTextHighlights, markdown]);

    return (
        <>
            <div className="markdown-editor" ref={editorHost} />
            {errorUnderPointer &&
                ReactDom.createPortal(
                    <div
                        className="markdown-editor-mark-said"
                        style={{
                            top: errorUnderPointer.top,
                            left: errorUnderPointer.left,
                        }}
                        onMouseEnter={() => {
                            pointerIsOnTheTooltip.current = true;
                            clearTimeout(hidingTheTooltip.current);
                        }}
                        onMouseLeave={() => {
                            pointerIsOnTheTooltip.current = false;
                            sayErrorUnderPointer(null);
                        }}
                    >
                        <LinterTooltip.LinterTooltip
                            errors={[errorUnderPointer.error]}
                            onFixAsked={onFixAsked}
                        />
                    </div>,
                    document.body,
                )}
        </>
    );
}

const NEIGHBOURHOOD_AROUND_THE_CURSOR = 40;

function whereTheCursorStandsInTheNewText(
    shown: string,
    wanted: string,
    stoodAt: number,
): number {
    if (shown.length === wanted.length) {
        return stoodAt;
    }
    const besideTheEdit = whereTheCursorStandsBesideTextAddedOrTakenAtIt(
        shown,
        wanted,
        stoodAt,
    );
    if (besideTheEdit !== null) {
        return besideTheEdit;
    }
    const wouldStandAt = Math.min(
        wanted.length,
        Math.round((stoodAt * wanted.length) / (shown.length || 1)),
    );
    const neighbourhood = shown.slice(
        Math.max(0, stoodAt - NEIGHBOURHOOD_AROUND_THE_CURSOR),
        stoodAt,
    );
    const neighbourhoodEndsAt = whereTheNeighbourhoodEndsNow(
        wanted,
        neighbourhood,
        wouldStandAt,
    );
    return neighbourhoodEndsAt < 0 ? wouldStandAt : neighbourhoodEndsAt;
}

function whereTheCursorStandsBesideTextAddedOrTakenAtIt(
    shown: string,
    wanted: string,
    stoodAt: number,
): number | null {
    const shorter = Math.min(shown.length, wanted.length);
    let sharedAtTheEnd = 0;
    while (
        sharedAtTheEnd < shorter &&
        sharedAtTheEnd < shown.length - stoodAt &&
        shown[shown.length - 1 - sharedAtTheEnd] ===
            wanted[wanted.length - 1 - sharedAtTheEnd]
    ) {
        sharedAtTheEnd += 1;
    }
    let sharedAtTheStart = 0;
    while (
        sharedAtTheStart < shorter - sharedAtTheEnd &&
        shown[sharedAtTheStart] === wanted[sharedAtTheStart]
    ) {
        sharedAtTheStart += 1;
    }
    if (sharedAtTheStart + sharedAtTheEnd !== shorter) {
        return null;
    }
    const editEndsInTheShownText = shown.length - sharedAtTheEnd;
    if (stoodAt === editEndsInTheShownText) {
        return wanted.length - sharedAtTheEnd;
    }
    if (stoodAt === sharedAtTheStart) {
        return stoodAt;
    }
    return null;
}

function whereTheNeighbourhoodEndsNow(
    wanted: string,
    neighbourhood: string,
    wouldStandAt: number,
): number {
    if (!neighbourhood) {
        return -1;
    }
    const before = wanted.lastIndexOf(neighbourhood, wouldStandAt);
    const after = wanted.indexOf(neighbourhood, wouldStandAt);
    if (before < 0 && after < 0) {
        return -1;
    }
    if (before < 0) {
        return after + neighbourhood.length;
    }
    if (after < 0) {
        return before + neighbourhood.length;
    }
    return Math.abs(before + neighbourhood.length - wouldStandAt) <=
        Math.abs(after + neighbourhood.length - wouldStandAt)
        ? before + neighbourhood.length
        : after + neighbourhood.length;
}
