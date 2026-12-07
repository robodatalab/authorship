import * as React from "react";
import * as ReactDom from "react-dom";
import * as monaco from "monaco-editor/editor/editor.api";
import * as MonacoMarkdown from "monaco-editor/languages/definitions/markdown/markdown.js";
import "monaco-editor/editor/contrib/multicursor/browser/multicursor.js";
import * as LinterTooltip from "../linter/LinterTooltip";

import * as TextWordsIterator from "authordoc/iterators/text_words_iterator";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import type * as MarkdownEditor from "./MarkdownEditor";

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

const TOOLTIP_HIDE_DELAY_MS = 200;
const MONACO_THEME_FROM_VSCODE = "author-file-editor";

interface MonacoMarkdownEditorProps {
    id?: string;
    children: string;
    errors?: CheckProse.ProseCheckError[];
    onFixAsked?: (error: CheckProse.ProseCheckError) => void;
    onTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked?: (clickedFrom: number, clickedTo: number) => void;
    onChanged?: (markdown: string) => void;
    onQuitEditMode?: () => void;
    ref?: React.Ref<MarkdownEditor.IRenderableText>;
}

interface HoveredProseError {
    error: CheckProse.ProseCheckError;
    top: number;
    left: number;
}

export function MonacoMarkdownEditor({
    id,
    children: markdown,
    errors = [],
    onFixAsked = () => undefined,
    onTextSelected = () => undefined,
    onTextClicked = () => undefined,
    onChanged = () => undefined,
    onQuitEditMode = () => undefined,
    ref,
}: MonacoMarkdownEditorProps) {
    const editorContainerRef = React.useRef<HTMLDivElement>(null);
    const editorRef = React.useRef<monaco.editor.IStandaloneCodeEditor | null>(
        null,
    );
    const latestErrors = React.useRef(errors);
    latestErrors.current = errors;
    const [hoveredError, setHoveredError] =
        React.useState<HoveredProseError | null>(null);
    const tooltipHideTimer = React.useRef<
        ReturnType<typeof setTimeout> | undefined
    >(undefined);
    const isPointerOverTooltip = React.useRef(false);
    const latestCallbacks = React.useRef({
        onChanged,
        onQuitEditMode,
        onTextSelected,
        onTextClicked,
    });
    latestCallbacks.current = {
        onChanged,
        onQuitEditMode,
        onTextSelected,
        onTextClicked,
    };

    React.useEffect(() => {
        const editorContainer = editorContainerRef.current;
        if (!editorContainer) {
            return;
        }
        const bodyStyle = getComputedStyle(document.body);
        const editorForeground = bodyStyle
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
        const editor = monaco.editor.create(editorContainer, {
            value: markdown,
            language: "markdown",
            theme: MONACO_THEME_FROM_VSCODE,
            editContext: false,
            automaticLayout: true,
            fontFamily:
                bodyStyle
                    .getPropertyValue("--vscode-editor-font-family")
                    .trim() || undefined,
            fontSize:
                parseFloat(
                    bodyStyle.getPropertyValue("--vscode-editor-font-size"),
                ) || undefined,
            fontWeight:
                bodyStyle
                    .getPropertyValue("--vscode-editor-font-weight")
                    .trim() || undefined,
            lineHeight:
                parseFloat(
                    bodyStyle.getPropertyValue(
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
            editorContainer.style.height = `${editor.getContentHeight()}px`;
            editor.layout();
        };

        const findErrorAtPointer = (
            event: monaco.editor.IEditorMouseEvent,
        ): HoveredProseError | null => {
            const model = editor.getModel();
            const position = event.target.position;
            if (!model || !position) {
                return null;
            }
            const offset = model.getOffsetAt(position);
            const error = latestErrors.current.find(
                (proseError) =>
                    offset >= proseError.startCharacterOffsetInCell &&
                    offset <= proseError.endCharacterOffsetInCell,
            );
            const visiblePosition =
                error && editor.getScrolledVisiblePosition(position);
            if (!error || !visiblePosition) {
                return null;
            }
            const editorRectangle = editorContainer.getBoundingClientRect();
            return {
                error,
                top:
                    editorRectangle.top +
                    visiblePosition.top +
                    visiblePosition.height,
                left: editorRectangle.left + visiblePosition.left,
            };
        };

        const contentSizeSubscription =
            editor.onDidContentSizeChange(fitToContent);
        const scheduleTooltipHide = (): void => {
            clearTimeout(tooltipHideTimer.current);
            tooltipHideTimer.current = setTimeout(() => {
                if (!isPointerOverTooltip.current) {
                    setHoveredError(null);
                }
            }, TOOLTIP_HIDE_DELAY_MS);
        };
        const mouseMoveSubscription = editor.onMouseMove((event) => {
            const errorAtPointer = findErrorAtPointer(event);
            if (errorAtPointer) {
                clearTimeout(tooltipHideTimer.current);
                setHoveredError(errorAtPointer);
            } else {
                scheduleTooltipHide();
            }
        });
        const mouseLeaveSubscription = editor.onMouseLeave(scheduleTooltipHide);
        const contentChangeSubscription = editor.onDidChangeModelContent(
            (event) => {
                if (event.isFlush) {
                    return;
                }
                latestCallbacks.current.onChanged(editor.getValue());
            },
        );
        const selectionChangeSubscription = editor.onDidChangeCursorSelection(
            (event) => {
                const model = editor.getModel();
                if (!model) {
                    return;
                }
                latestCallbacks.current.onTextSelected(
                    model.getOffsetAt(event.selection.getStartPosition()),
                    model.getOffsetAt(event.selection.getEndPosition()),
                );
            },
        );
        const mouseUpSubscription = editor.onMouseUp((event) => {
            const model = editor.getModel();
            const position = event.target.position;
            if (!model || !position) {
                return;
            }
            const clickedOffset = model.getOffsetAt(position);
            const editedMarkdown = editor.getValue();
            const wordsIterator = new TextWordsIterator.TextWordsIterator(
                editedMarkdown,
            );
            const words = Array.from(wordsIterator);
            const clickedWord =
                words.find(
                    (word) =>
                        word.startCharacterOffset <= clickedOffset &&
                        clickedOffset <= word.endCharacterOffset,
                ) ?? null;
            if (clickedWord === null) {
                return;
            }
            latestCallbacks.current.onTextClicked(
                clickedWord.startCharacterOffset,
                clickedWord.endCharacterOffset,
            );
        });
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (event.key === "Escape") {
                latestCallbacks.current.onQuitEditMode();
            }
        };
        window.addEventListener("keydown", handleKeyDown, true);
        editorRef.current = editor;

        fitToContent();
        editor.focus();

        return () => {
            editorRef.current = null;
            window.removeEventListener("keydown", handleKeyDown, true);
            clearTimeout(tooltipHideTimer.current);
            contentSizeSubscription.dispose();
            mouseMoveSubscription.dispose();
            mouseLeaveSubscription.dispose();
            contentChangeSubscription.dispose();
            selectionChangeSubscription.dispose();
            mouseUpSubscription.dispose();
            editor.dispose();
        };
    }, []);

    React.useEffect(() => {
        const editor = editorRef.current;
        const model = editor?.getModel();
        if (!editor || !model || editor.getValue() === markdown) {
            return;
        }
        const oldText = editor.getValue();
        const position = editor.getPosition();
        const cursorOffset = position ? model.getOffsetAt(position) : 0;
        editor.setValue(markdown);
        editor.setPosition(
            model.getPositionAt(
                mapCursorOffsetToNewText(oldText, markdown, cursorOffset),
            ),
        );
    }, [markdown]);

    React.useEffect(() => {
        const editor = editorRef.current;
        if (editor && editor.getValue() !== markdown) {
            editor.setValue(markdown);
        }
    }, [markdown]);

    React.useImperativeHandle(
        ref,
        () => ({
            locationOfRenderedText: (from, to) => {
                const editor = editorRef.current;
                const editorContainer = editorContainerRef.current;
                const model = editor?.getModel();
                if (!editor || !editorContainer || !model) {
                    return null;
                }
                const startPosition = model.getPositionAt(from);
                const endPosition = model.getPositionAt(to);
                const startVisiblePosition =
                    editor.getScrolledVisiblePosition(startPosition);
                const endVisiblePosition =
                    editor.getScrolledVisiblePosition(endPosition);
                if (!startVisiblePosition || !endVisiblePosition) {
                    return null;
                }
                const editorRectangle = editorContainer.getBoundingClientRect();
                return {
                    startsAt: {
                        x: editorRectangle.left + startVisiblePosition.left,
                        top: editorRectangle.top + startVisiblePosition.top,
                        bottom:
                            editorRectangle.top +
                            startVisiblePosition.top +
                            startVisiblePosition.height,
                    },
                    endsAt: {
                        x: editorRectangle.left + endVisiblePosition.left,
                        top: editorRectangle.top + endVisiblePosition.top,
                        bottom:
                            editorRectangle.top +
                            endVisiblePosition.top +
                            endVisiblePosition.height,
                    },
                };
            },
            rectanglesOfRenderedText: (from, to) => {
                const editor = editorRef.current;
                const editorContainer = editorContainerRef.current;
                const model = editor?.getModel();
                if (!editor || !editorContainer || !model) {
                    return [];
                }
                const startPosition = model.getPositionAt(from);
                const endPosition = model.getPositionAt(to);
                const startVisiblePosition =
                    editor.getScrolledVisiblePosition(startPosition);
                const endVisiblePosition =
                    editor.getScrolledVisiblePosition(endPosition);
                if (!startVisiblePosition || !endVisiblePosition) {
                    return [];
                }
                const editorRectangle = editorContainer.getBoundingClientRect();
                const editorLayout = editor.getLayoutInfo();
                const textLeft =
                    editorRectangle.left + editorLayout.contentLeft;
                const textRight = textLeft + editorLayout.contentWidth;
                const firstLineTop =
                    editorRectangle.top + startVisiblePosition.top;
                const lastLineTop =
                    editorRectangle.top + endVisiblePosition.top;
                if (firstLineTop === lastLineTop) {
                    return [
                        {
                            left:
                                editorRectangle.left +
                                startVisiblePosition.left,
                            top: firstLineTop,
                            right:
                                editorRectangle.left + endVisiblePosition.left,
                            bottom: firstLineTop + startVisiblePosition.height,
                        },
                    ];
                }
                const firstLine = {
                    left: editorRectangle.left + startVisiblePosition.left,
                    top: firstLineTop,
                    right: textRight,
                    bottom: firstLineTop + startVisiblePosition.height,
                };
                const lastLine = {
                    left: textLeft,
                    top: lastLineTop,
                    right: editorRectangle.left + endVisiblePosition.left,
                    bottom: lastLineTop + endVisiblePosition.height,
                };
                if (firstLine.bottom >= lastLine.top) {
                    return [firstLine, lastLine];
                }
                const linesBetween = {
                    left: textLeft,
                    top: firstLine.bottom,
                    right: textRight,
                    bottom: lastLine.top,
                };
                return [firstLine, linesBetween, lastLine];
            },
        }),
        [markdown],
    );

    return (
        <>
            <div id={id} className="markdown-editor" ref={editorContainerRef} />
            {hoveredError &&
                ReactDom.createPortal(
                    <div
                        className="markdown-editor-error-tooltip"
                        style={{
                            top: hoveredError.top,
                            left: hoveredError.left,
                        }}
                        onMouseEnter={() => {
                            isPointerOverTooltip.current = true;
                            clearTimeout(tooltipHideTimer.current);
                        }}
                        onMouseLeave={() => {
                            isPointerOverTooltip.current = false;
                            setHoveredError(null);
                        }}
                    >
                        <LinterTooltip.LinterTooltip
                            errors={[hoveredError.error]}
                            onFixAsked={onFixAsked}
                        />
                    </div>,
                    document.body,
                )}
        </>
    );
}

const CURSOR_CONTEXT_LENGTH = 40;

function mapCursorOffsetToNewText(
    oldText: string,
    newText: string,
    cursorOffset: number,
): number {
    if (oldText.length === newText.length) {
        return cursorOffset;
    }
    const offsetAcrossSingleEdit = mapCursorOffsetAcrossSingleEdit(
        oldText,
        newText,
        cursorOffset,
    );
    if (offsetAcrossSingleEdit !== null) {
        return offsetAcrossSingleEdit;
    }
    const proportionalOffset = Math.min(
        newText.length,
        Math.round((cursorOffset * newText.length) / (oldText.length || 1)),
    );
    const textBeforeCursor = oldText.slice(
        Math.max(0, cursorOffset - CURSOR_CONTEXT_LENGTH),
        cursorOffset,
    );
    const nearestOccurrenceEnd = findEndOfNearestOccurrence(
        newText,
        textBeforeCursor,
        proportionalOffset,
    );
    return nearestOccurrenceEnd < 0 ? proportionalOffset : nearestOccurrenceEnd;
}

function mapCursorOffsetAcrossSingleEdit(
    oldText: string,
    newText: string,
    cursorOffset: number,
): number | null {
    const shorterLength = Math.min(oldText.length, newText.length);
    let commonSuffixLength = 0;
    while (
        commonSuffixLength < shorterLength &&
        commonSuffixLength < oldText.length - cursorOffset &&
        oldText[oldText.length - 1 - commonSuffixLength] ===
            newText[newText.length - 1 - commonSuffixLength]
    ) {
        commonSuffixLength += 1;
    }
    let commonPrefixLength = 0;
    while (
        commonPrefixLength < shorterLength - commonSuffixLength &&
        oldText[commonPrefixLength] === newText[commonPrefixLength]
    ) {
        commonPrefixLength += 1;
    }
    if (commonPrefixLength + commonSuffixLength !== shorterLength) {
        return null;
    }
    const editEndOffsetInOldText = oldText.length - commonSuffixLength;
    if (cursorOffset === editEndOffsetInOldText) {
        return newText.length - commonSuffixLength;
    }
    if (cursorOffset === commonPrefixLength) {
        return cursorOffset;
    }
    return null;
}

function findEndOfNearestOccurrence(
    text: string,
    searchedText: string,
    nearOffset: number,
): number {
    if (!searchedText) {
        return -1;
    }
    const occurrenceBefore = text.lastIndexOf(searchedText, nearOffset);
    const occurrenceAfter = text.indexOf(searchedText, nearOffset);
    if (occurrenceBefore < 0 && occurrenceAfter < 0) {
        return -1;
    }
    if (occurrenceBefore < 0) {
        return occurrenceAfter + searchedText.length;
    }
    if (occurrenceAfter < 0) {
        return occurrenceBefore + searchedText.length;
    }
    return Math.abs(occurrenceBefore + searchedText.length - nearOffset) <=
        Math.abs(occurrenceAfter + searchedText.length - nearOffset)
        ? occurrenceBefore + searchedText.length
        : occurrenceAfter + searchedText.length;
}
