import * as React from "react";
import "./MarkdownEditor.css";
import * as MarkdownViewer from "./MarkdownViewer";
import * as MonacoMarkdownEditor from "./MonacoMarkdownEditor";
import * as MultiEditorRenderTextLocator from "./MultiEditorRenderTextLocator";
import * as SingleActiveMarkdownEditorController from "../controllers/SingleActiveMarkdownEditorController";

export interface MarkdownEditorTextEdge {
    x: number;
    top: number;
    bottom: number;
}

export interface MarkdownEditorTextOnScreen {
    startsAt: MarkdownEditorTextEdge;
    endsAt: MarkdownEditorTextEdge;
}

export interface MarkdownEditorTextRectangle {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface IRenderableText {
    locationOfRenderedText(
        from: number,
        to: number,
    ): MarkdownEditorTextOnScreen | null;
    rectanglesOfRenderedText(
        from: number,
        to: number,
    ): MarkdownEditorTextRectangle[];
}

const RenderableTextContext = React.createContext<IRenderableText | null>(null);

interface MarkdownEditorProps {
    id?: string;
    disabled: boolean;
    markdown: string;
    children?: React.ReactNode;
    onTextSelected?: (selectedFrom: number, selectedTo: number) => void;
    onTextClicked?: (clickedFrom: number, clickedTo: number) => void;
    onDoubleClick?: () => void;
    onChanged?: (markdown: string) => void;
    ref?: React.Ref<IRenderableText>;
}

export function MarkdownEditor({
    id,
    disabled,
    markdown,
    children,
    onTextSelected,
    onTextClicked,
    onDoubleClick,
    onChanged,
    ref,
}: MarkdownEditorProps) {
    const [renderableText, setRenderableText] =
        React.useState<IRenderableText | null>(null);
    const [isDisabled, setDisabled] = React.useState(disabled);
    SingleActiveMarkdownEditorController.useSingleActiveMarkdownEditorController(
        isDisabled,
        setDisabled,
    );

    const renderedMarkdown = React.useMemo<IRenderableText>(
        () => ({
            locationOfRenderedText: (from, to) => {
                const location =
                    renderableText?.locationOfRenderedText(from, to) ?? null;
                return location;
            },
            rectanglesOfRenderedText: (from, to) => {
                const textRectangles =
                    renderableText?.rectanglesOfRenderedText(from, to) ?? [];
                return textRectangles;
            },
        }),
        [renderableText],
    );

    React.useImperativeHandle(ref, () => renderedMarkdown, [renderedMarkdown]);
    MultiEditorRenderTextLocator.useRegisterRenderedText(id, renderedMarkdown);

    const handleQuitEditMode = () => {
        setDisabled(true);
    };
    const handleDoubleClick = () => {
        setDisabled(false);
        onDoubleClick?.();
    };
    React.useEffect(() => {
        setDisabled(disabled);
    }, [disabled]);

    return (
        <>
            {isDisabled ? (
                <MarkdownViewer.MarkdownViewer
                    ref={setRenderableText}
                    id={id}
                    onTextSelected={onTextSelected}
                    onTextClicked={onTextClicked}
                    onDoubleClick={handleDoubleClick}
                >
                    {markdown}
                </MarkdownViewer.MarkdownViewer>
            ) : (
                <MonacoMarkdownEditor.MonacoMarkdownEditor
                    ref={setRenderableText}
                    id={id}
                    onTextSelected={onTextSelected}
                    onTextClicked={onTextClicked}
                    onChanged={onChanged}
                    onQuitEditMode={handleQuitEditMode}
                >
                    {markdown}
                </MonacoMarkdownEditor.MonacoMarkdownEditor>
            )}
            <RenderableTextContext.Provider value={renderedMarkdown}>
                {children}
            </RenderableTextContext.Provider>
        </>
    );
}

export function useAccessRenderedMarkdown(): IRenderableText {
    const renderedMarkdown = React.useContext(RenderableTextContext);
    if (renderedMarkdown === null) {
        throw new Error(
            "useAccessRenderedMarkdown can be used only in a child of MarkdownEditor",
        );
    }
    return renderedMarkdown;
}
