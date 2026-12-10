import * as React from "react";
import * as MarkdownEditor from "../markdown/MarkdownEditor";

interface HighlightProps {
    id?: string;
    from: number;
    to: number;
    className: string;
}

export function Highlight({ id, from, to, className }: HighlightProps) {
    const renderedMarkdown = MarkdownEditor.useAccessRenderedMarkdown();
    const overlayRef = React.useRef<HTMLDivElement>(null);
    const [textRectangles, setTextRectangles] = React.useState<
        MarkdownEditor.MarkdownEditorTextRectangle[]
    >([]);

    React.useLayoutEffect(() => {
        const overlay = overlayRef.current;
        if (!overlay) {
            return;
        }
        const positionOverText = (): void => {
            const overlayDrawnAt = overlay.getBoundingClientRect();
            const rectanglesOnScreen =
                renderedMarkdown.rectanglesOfRenderedText(from, to);
            const rectanglesInOverlay = rectanglesOnScreen.map((rectangle) => ({
                left: rectangle.left - overlayDrawnAt.left,
                top: rectangle.top - overlayDrawnAt.top,
                right: rectangle.right - overlayDrawnAt.left,
                bottom: rectangle.bottom - overlayDrawnAt.top,
            }));
            setTextRectangles(rectanglesInOverlay);
        };
        positionOverText();
        const resizeObserver = new ResizeObserver(positionOverText);
        const overlaidElement = overlay.parentElement ?? overlay;
        resizeObserver.observe(overlaidElement);
        return () => resizeObserver.disconnect();
    }, [renderedMarkdown, from, to]);

    return (
        <div id={id} className="markdown-editor-highlight" ref={overlayRef}>
            {textRectangles.map((rectangle, rectangleIndex) => (
                <div
                    key={rectangleIndex}
                    className={className}
                    style={{
                        left: rectangle.left,
                        top: rectangle.top,
                        width: rectangle.right - rectangle.left,
                        height: rectangle.bottom - rectangle.top,
                    }}
                />
            ))}
        </div>
    );
}
