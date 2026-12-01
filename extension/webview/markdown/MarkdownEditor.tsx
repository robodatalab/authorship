import * as React from "react";
import * as ReactDom from "react-dom";
import * as monaco from "monaco-editor/editor/editor.api";
import * as MonacoMarkdown from "monaco-editor/languages/definitions/markdown/markdown.js";
import "monaco-editor/editor/contrib/multicursor/browser/multicursor.js";
import * as Marked from "marked";
import * as AuthorFileEditorFind from "../author_editor/AuthorFileEditorFind";
import * as LinterTooltip from "../linter/LinterTooltip";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";
import * as TextWordsIterator from "authordoc/iterators/text_words_iterator";
import "./MarkdownEditor.css";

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
const STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES = 6;
const MARKDOWN_WORDS_A_RENDERED_WORD_MAY_SKIP = 8;

export interface MarkdownEditorStoryTextHighlight {
    startCharacterOffsetInCell: number;
    endCharacterOffsetInCell: number;
    highlightColor: number;
    emphasized: boolean;
}

const NO_STORY_TEXT_HIGHLIGHTS: MarkdownEditorStoryTextHighlight[] = [];

interface MarkdownEditorBeingEdited {
    editorBeingEdited: string | null;
    editMarkdownEditor: (editorId: string | null) => void;
}

const MarkdownEditorBeingEditedContext =
    React.createContext<MarkdownEditorBeingEdited | null>(null);

export interface MarkdownEditorTextEdge {
    x: number;
    top: number;
    bottom: number;
}

export interface MarkdownEditorTextOnScreen {
    startsAt: MarkdownEditorTextEdge;
    endsAt: MarkdownEditorTextEdge;
}

export interface ComponentWithTextLocation {
    locationOfRenderedText(
        from: number,
        to: number,
    ): MarkdownEditorTextOnScreen | null;
}

export interface ComponentWithCellTextLocation {
    locationOfRenderedText(
        editorId: string,
        from: number,
        to: number,
    ): MarkdownEditorTextOnScreen | null;
}

interface MarkdownEditorsDrawn extends ComponentWithCellTextLocation {
    createTextLocationRef: (
        editorId: string,
    ) => (component: ComponentWithTextLocation | null) => void;
}

const MarkdownEditorsDrawnContext =
    React.createContext<MarkdownEditorsDrawn | null>(null);

const TimesTheMarkdownEditorsWereDrawnContext = React.createContext(0);

export function MarkdownEditorMediator({
    children,
    onEditingTheCell,
    ref,
}: {
    children: React.ReactNode;
    onEditingTheCell: (cellId: string | null) => void;
    ref?: React.Ref<ComponentWithCellTextLocation>;
}) {
    const [editorBeingEdited, editMarkdownEditor] = React.useState<
        string | null
    >(null);
    const sayWhichCellIsBeingEdited = React.useRef(onEditingTheCell);
    sayWhichCellIsBeingEdited.current = onEditingTheCell;
    const theCellTheHostWasTold = React.useRef<string | null>(null);
    const componentsWithTextLocation = React.useRef(
        new Map<string, ComponentWithTextLocation>(),
    );
    const [timesTheEditorsWereDrawn, countADrawing] = React.useState(0);
    const beingEdited = React.useMemo(
        () => ({ editorBeingEdited, editMarkdownEditor }),
        [editorBeingEdited],
    );
    const editorsDrawn = React.useMemo<MarkdownEditorsDrawn>(
        () => ({
            createTextLocationRef: (editorId) => (component) => {
                if (component) {
                    componentsWithTextLocation.current.set(editorId, component);
                } else {
                    componentsWithTextLocation.current.delete(editorId);
                }
                countADrawing((times) => times + 1);
            },
            locationOfRenderedText: (editorId, from, to) => {
                const component =
                    componentsWithTextLocation.current.get(editorId);
                const location =
                    component?.locationOfRenderedText(from, to) ?? null;
                return location;
            },
        }),
        [],
    );
    React.useImperativeHandle(
        ref,
        () => ({ locationOfRenderedText: editorsDrawn.locationOfRenderedText }),
        [editorsDrawn],
    );

    React.useEffect(() => {
        if (theCellTheHostWasTold.current === editorBeingEdited) {
            return;
        }
        theCellTheHostWasTold.current = editorBeingEdited;
        sayWhichCellIsBeingEdited.current(editorBeingEdited);
    }, [editorBeingEdited]);

    return (
        <MarkdownEditorBeingEditedContext.Provider value={beingEdited}>
            <MarkdownEditorsDrawnContext.Provider value={editorsDrawn}>
                <TimesTheMarkdownEditorsWereDrawnContext.Provider
                    value={timesTheEditorsWereDrawn}
                >
                    {children}
                </TimesTheMarkdownEditorsWereDrawnContext.Provider>
            </MarkdownEditorsDrawnContext.Provider>
        </MarkdownEditorBeingEditedContext.Provider>
    );
}

function useMarkdownEditorsDrawn(): MarkdownEditorsDrawn {
    const editorsDrawn = React.useContext(MarkdownEditorsDrawnContext);
    if (!editorsDrawn) {
        throw new Error(
            "A MarkdownEditor can only be rendered inside a MarkdownEditorMediator.",
        );
    }
    return editorsDrawn;
}

export function useWhereTheMarkdownEditorsDrawTheirText(): {
    whereTheTextIsDrawn: MarkdownEditorsDrawn["locationOfRenderedText"];
    timesTheEditorsWereDrawn: number;
} {
    const editorsDrawn = useMarkdownEditorsDrawn();
    const timesTheEditorsWereDrawn = React.useContext(
        TimesTheMarkdownEditorsWereDrawnContext,
    );
    return {
        whereTheTextIsDrawn: editorsDrawn.locationOfRenderedText,
        timesTheEditorsWereDrawn,
    };
}

function useMarkdownEditorBeingEdited(editorId: string) {
    const mediator = React.useContext(MarkdownEditorBeingEditedContext);
    if (!mediator) {
        throw new Error(
            "A MarkdownEditor can only be rendered inside a MarkdownEditorMediator.",
        );
    }
    return {
        isEditing: mediator.editorBeingEdited === editorId,
        beginEditing: () => mediator.editMarkdownEditor(editorId),
        finishEditing: () => mediator.editMarkdownEditor(null),
    };
}

export function useTimesTheHostRewroteIt(markdown: string): {
    timesTheHostRewroteIt: number;
    theAuthorTyped: (markdown: string) => void;
} {
    const typedAndNotYetEchoed = React.useRef<string[]>([]);
    const [timesTheHostRewroteIt, countAHostRewrite] = React.useState(0);

    React.useEffect(() => {
        const echoed = typedAndNotYetEchoed.current.indexOf(markdown);
        if (echoed >= 0) {
            typedAndNotYetEchoed.current.splice(0, echoed + 1);
            return;
        }
        typedAndNotYetEchoed.current = [];
        countAHostRewrite((times) => times + 1);
    }, [markdown]);

    return {
        timesTheHostRewroteIt,
        theAuthorTyped: (typed) => typedAndNotYetEchoed.current.push(typed),
    };
}

interface MarkdownEditorProps {
    cellId: string;
    markdown: string;
    timesTheHostWroteIt?: number;
    onMarkdownCommitted: (markdown: string) => void;
    errors?: CheckProse.ProseCheckError[];
    highlights?: AuthorFileEditorFind.AuthorFileEditorFindHighlight[];
    storyTextHighlights?: MarkdownEditorStoryTextHighlight[];
    onFixAsked?: (error: CheckProse.ProseCheckError) => void;
    onTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked?: (clickedAt: number) => void;
    children?: (markdown: string) => React.ReactNode;
}

export function MarkdownEditor({
    cellId,
    markdown,
    timesTheHostWroteIt = 0,
    onMarkdownCommitted,
    errors = [],
    highlights = [],
    storyTextHighlights = NO_STORY_TEXT_HIGHLIGHTS,
    onFixAsked = () => undefined,
    onTextSelected,
    onTextClicked,
    children,
}: MarkdownEditorProps) {
    const { isEditing, beginEditing, finishEditing } =
        useMarkdownEditorBeingEdited(cellId);
    const editorsDrawn = useMarkdownEditorsDrawn();
    const [markdownShown, showMarkdown] = React.useState(markdown);
    const renderedMarkdown = React.useRef<HTMLDivElement>(null);
    const textSelectedNow = React.useRef(onTextSelected);
    textSelectedNow.current = onTextSelected;

    React.useEffect(() => {
        showMarkdown(markdown);
    }, [timesTheHostWroteIt]);

    React.useEffect(() => {
        if (isEditing || children || !textSelectedNow.current) {
            return;
        }
        const selectionChanged = (): void => {
            const rendered = renderedMarkdown.current;
            const selection = document.getSelection();
            if (!rendered || !selection || selection.rangeCount === 0) {
                return;
            }
            const selected = selection.getRangeAt(0);
            if (
                !rendered.contains(selected.startContainer) ||
                !rendered.contains(selected.endContainer)
            ) {
                return;
            }
            if (selected.collapsed) {
                textSelectedNow.current?.(0, 0);
                return;
            }
            const inTheMarkdown = whereTheRenderedSelectionStandsInTheMarkdown(
                markdownShown,
                rendered,
                selected,
            );
            textSelectedNow.current?.(inTheMarkdown.from, inTheMarkdown.to);
        };
        document.addEventListener("selectionchange", selectionChanged);
        return () =>
            document.removeEventListener("selectionchange", selectionChanged);
    }, [isEditing, children, markdownShown]);

    const renderedHtml =
        isEditing || children
            ? ""
            : AuthorFileEditorFind.markedUp(
                  Marked.marked.parse(
                      AuthorFileEditorFind.fenced(markdownShown, highlights),
                      {
                          async: false,
                          gfm: true,
                      },
                  ),
              );
    const renderedHtmlThatKeepsTheSelection = React.useMemo(
        () => ({ __html: renderedHtml }),
        [renderedHtml],
    );

    const textLocationRef = React.useMemo(
        () => editorsDrawn.createTextLocationRef(cellId),
        [editorsDrawn, cellId],
    );
    React.useImperativeHandle(
        isEditing || children ? null : textLocationRef,
        () => ({
            locationOfRenderedText: (from, to) => {
                const rendered = renderedMarkdown.current;
                if (!rendered) {
                    return null;
                }
                const range = renderedRangeOfTheMarkdown(
                    markdownShown,
                    rendered,
                    from,
                    to,
                );
                if (!range) {
                    return null;
                }
                const textOnScreen = textOnScreenOf(range);
                return textOnScreen;
            },
        }),
        [markdownShown, renderedHtml],
    );

    function theAuthorClickedTheRenderedText(): void {
        const rendered = renderedMarkdown.current;
        const selection = document.getSelection();
        if (
            !onTextClicked ||
            !rendered ||
            !selection ||
            selection.rangeCount === 0
        ) {
            return;
        }
        const clicked = selection.getRangeAt(0);
        if (!clicked.collapsed || !rendered.contains(clicked.startContainer)) {
            return;
        }
        const clickedAt = whereTheRenderedCaretStandsInTheMarkdown(
            markdownShown,
            rendered,
            clicked,
        );
        if (clickedAt !== null) {
            onTextClicked(clickedAt);
        }
    }

    React.useEffect(() => {
        const rendered = renderedMarkdown.current;
        if (
            isEditing ||
            children ||
            !rendered ||
            storyTextHighlights.length === 0 ||
            typeof Highlight === "undefined"
        ) {
            return;
        }
        const drawn = storyTextHighlights.flatMap((highlighted) => {
            const range = renderedRangeOfTheMarkdown(
                markdownShown,
                rendered,
                highlighted.startCharacterOffsetInCell,
                highlighted.endCharacterOffsetInCell,
            );
            return range
                ? [
                      {
                          highlight: storyTextHighlightOf(highlighted),
                          range,
                      },
                  ]
                : [];
        });
        for (const { highlight, range } of drawn) {
            highlight.add(range);
        }
        return () => {
            for (const { highlight, range } of drawn) {
                highlight.delete(range);
            }
        };
    }, [isEditing, children, markdownShown, renderedHtml, storyTextHighlights]);

    if (!isEditing && children) {
        return (
            <div className="markdown-rendered" onDoubleClick={beginEditing}>
                {children(
                    AuthorFileEditorFind.fenced(markdownShown, highlights),
                )}
            </div>
        );
    }

    if (!isEditing) {
        return (
            <div
                className="markdown-rendered"
                ref={renderedMarkdown}
                onClick={theAuthorClickedTheRenderedText}
                onDoubleClick={beginEditing}
                dangerouslySetInnerHTML={renderedHtmlThatKeepsTheSelection}
            />
        );
    }

    return (
        <MonacoMarkdownEditor
            cellId={cellId}
            markdown={markdownShown}
            errors={errors}
            highlights={highlights}
            storyTextHighlights={storyTextHighlights}
            onFixAsked={onFixAsked}
            onTextSelected={onTextSelected ?? (() => undefined)}
            onTextClicked={onTextClicked ?? (() => undefined)}
            onMarkdownChanged={(typed) => {
                showMarkdown(typed);
                onMarkdownCommitted(typed);
            }}
            onFinished={finishEditing}
        />
    );
}

function renderedCharactersBefore(
    rendered: HTMLElement,
    node: Node,
    offset: number,
): number {
    const before = document.createRange();
    before.setStart(rendered, 0);
    before.setEnd(node, offset);
    return before.toString().length;
}

function lettersAndDigitsOf(word: string): string {
    return word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function markdownWordOfEachRenderedWord(
    renderedWords: TextWordsIterator.TextWord[],
    markdownWords: TextWordsIterator.TextWord[],
): (number | null)[] {
    let nextMarkdownWord = 0;
    return renderedWords.map((renderedWord) => {
        const wanted = lettersAndDigitsOf(renderedWord.text);
        const lookedAsFarAs = Math.min(
            markdownWords.length,
            nextMarkdownWord + MARKDOWN_WORDS_A_RENDERED_WORD_MAY_SKIP,
        );
        for (
            let looked = nextMarkdownWord;
            looked < lookedAsFarAs;
            looked += 1
        ) {
            if (lettersAndDigitsOf(markdownWords[looked].text) === wanted) {
                nextMarkdownWord = looked + 1;
                return looked;
            }
        }
        return null;
    });
}

function storyTextHighlightOf(
    highlighted: MarkdownEditorStoryTextHighlight,
): Highlight {
    const color =
        highlighted.highlightColor %
        STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES;
    const highlightName = highlighted.emphasized
        ? `markdown-editor-story-text-highlight-emphasized-${color}`
        : `markdown-editor-story-text-highlight-${color}`;
    const registered = CSS.highlights.get(highlightName);
    if (registered) {
        return registered;
    }
    const highlight = new Highlight();
    CSS.highlights.set(highlightName, highlight);
    return highlight;
}

function renderedPositionOf(
    rendered: HTMLElement,
    renderedOffset: number,
): { node: Node; offset: number } | null {
    const walking = document.createTreeWalker(rendered, NodeFilter.SHOW_TEXT);
    let charactersPassed = 0;
    while (walking.nextNode()) {
        const text = walking.currentNode as Text;
        if (renderedOffset <= charactersPassed + text.data.length) {
            return { node: text, offset: renderedOffset - charactersPassed };
        }
        charactersPassed += text.data.length;
    }
    return null;
}

function renderedRangeOfTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    from: number,
    to: number,
): Range | null {
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const renderedWordsCovered = renderedWords.filter(
        (_renderedWord, renderedWordIndex) => {
            const markdownWord = markdownWordOfEach[renderedWordIndex];
            return (
                markdownWord !== null &&
                markdownWords[markdownWord].startCharacterOffset < to &&
                from < markdownWords[markdownWord].endCharacterOffset
            );
        },
    );
    if (renderedWordsCovered.length === 0) {
        return null;
    }
    const startsAt = renderedPositionOf(
        rendered,
        renderedWordsCovered[0].startCharacterOffset,
    );
    const endsAt = renderedPositionOf(
        rendered,
        renderedWordsCovered[renderedWordsCovered.length - 1]
            .endCharacterOffset,
    );
    if (!startsAt || !endsAt) {
        return null;
    }
    const range = document.createRange();
    range.setStart(startsAt.node, startsAt.offset);
    range.setEnd(endsAt.node, endsAt.offset);
    return range;
}

function textOnScreenOf(range: Range): MarkdownEditorTextOnScreen | null {
    const linesDrawn = [...range.getClientRects()];
    const firstLine = linesDrawn[0];
    const lastLine = linesDrawn[linesDrawn.length - 1];
    if (!firstLine || !lastLine) {
        return null;
    }
    return {
        startsAt: {
            x: firstLine.left,
            top: firstLine.top,
            bottom: firstLine.bottom,
        },
        endsAt: {
            x: lastLine.right,
            top: lastLine.top,
            bottom: lastLine.bottom,
        },
    };
}

function whereTheRenderedCaretStandsInTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    caret: Range,
): number | null {
    const caretAt = renderedCharactersBefore(
        rendered,
        caret.startContainer,
        caret.startOffset,
    );
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const wordsUpToTheCaret = renderedWords
        .map((renderedWord, renderedWordIndex) => ({
            renderedWord,
            markdownWord: markdownWordOfEach[renderedWordIndex],
        }))
        .filter(
            ({ renderedWord, markdownWord }) =>
                markdownWord !== null &&
                renderedWord.startCharacterOffset <= caretAt,
        );
    const wordAtTheCaret = wordsUpToTheCaret[wordsUpToTheCaret.length - 1];
    if (!wordAtTheCaret || wordAtTheCaret.markdownWord === null) {
        return null;
    }
    const markdownWord = markdownWords[wordAtTheCaret.markdownWord];
    return caretAt <= wordAtTheCaret.renderedWord.endCharacterOffset
        ? markdownWord.startCharacterOffset
        : markdownWord.endCharacterOffset + 1;
}

function whereTheRenderedSelectionStandsInTheMarkdown(
    markdown: string,
    rendered: HTMLElement,
    selected: Range,
): { from: number; to: number } {
    const selectedFrom = renderedCharactersBefore(
        rendered,
        selected.startContainer,
        selected.startOffset,
    );
    const selectedTo = renderedCharactersBefore(
        rendered,
        selected.endContainer,
        selected.endOffset,
    );
    const markdownTextWords = new TextWordsIterator.TextWordsIterator(markdown);
    const markdownWords = Array.from(markdownTextWords);
    const renderedTextWords = new TextWordsIterator.TextWordsIterator(
        rendered.textContent ?? "",
    );
    const renderedWords = Array.from(renderedTextWords);
    const markdownWordOfEach = markdownWordOfEachRenderedWord(
        renderedWords,
        markdownWords,
    );
    const markdownWordsSelected = renderedWords
        .map((renderedWord, renderedWordIndex) => ({
            renderedWord,
            markdownWord: markdownWordOfEach[renderedWordIndex],
        }))
        .filter(
            ({ renderedWord, markdownWord }) =>
                markdownWord !== null &&
                renderedWord.startCharacterOffset < selectedTo &&
                selectedFrom < renderedWord.endCharacterOffset,
        )
        .map(({ markdownWord }) => markdownWord as number);
    if (markdownWordsSelected.length === 0) {
        return { from: 0, to: 0 };
    }
    return {
        from: markdownWords[Math.min(...markdownWordsSelected)]
            .startCharacterOffset,
        to: markdownWords[Math.max(...markdownWordsSelected)]
            .endCharacterOffset,
    };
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

interface MonacoMarkdownEditorProps {
    cellId: string;
    markdown: string;
    errors: CheckProse.ProseCheckError[];
    highlights: AuthorFileEditorFind.AuthorFileEditorFindHighlight[];
    storyTextHighlights: MarkdownEditorStoryTextHighlight[];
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

function MonacoMarkdownEditor({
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
    const editorsDrawn = useMarkdownEditorsDrawn();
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
                        ? `markdown-editor-story-text-highlight markdown-editor-story-text-highlight-emphasized markdown-editor-story-text-highlight-${highlighted.highlightColor % STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES}`
                        : `markdown-editor-story-text-highlight markdown-editor-story-text-highlight-${highlighted.highlightColor % STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES}`,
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
