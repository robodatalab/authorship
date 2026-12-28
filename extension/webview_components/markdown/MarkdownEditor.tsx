import * as React from "react";
import "./MarkdownEditor.css";
import * as MarkdownViewer from "./MarkdownViewer";
import * as MonacoMarkdownEditor from "./MonacoMarkdownEditor";
import * as RadioPropertyGroupController from "../model_controllers/radio_property_group_controller";

const EDIT_MODE_GROUP = "markdown editor edit mode";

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
    disabled?: boolean;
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
    const editMode = React.useMemo<RadioPropertyGroupController.Activatable>(
        () => ({
            activate: () => {
                setDisabled(false);
            },
            deactivate: () => {
                setDisabled(true);
            },
        }),
        [],
    );
    React.useEffect(() => {
        if (id === undefined) {
            return;
        }
        RadioPropertyGroupController.RadioPropertyGroupController.registerActivatable(
            EDIT_MODE_GROUP,
            id,
            editMode,
        );
        return () => {
            RadioPropertyGroupController.RadioPropertyGroupController.unregisterActivatable(
                EDIT_MODE_GROUP,
                id,
            );
        };
    }, [id, editMode]);
    React.useEffect(() => {
        if (isDisabled || id === undefined) {
            return;
        }
        RadioPropertyGroupController.RadioPropertyGroupController.activate(
            EDIT_MODE_GROUP,
            id,
        );
    }, [isDisabled, id]);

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

    const textLocatorRef = React.useRef<HTMLDivElement>(null);
    React.useLayoutEffect(() => {
        const textLocatorElement = textLocatorRef.current;
        if (textLocatorElement === null) {
            return;
        }
        Object.assign(textLocatorElement, {
            rectanglesOfRenderedText: renderedMarkdown.rectanglesOfRenderedText,
        });
    }, [renderedMarkdown]);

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
            <div
                data-text-locator="rectanglesOfRenderedText"
                ref={textLocatorRef}
            >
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
            </div>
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
